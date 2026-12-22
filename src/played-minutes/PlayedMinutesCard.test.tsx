import 'fake-indexeddb/auto';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { hasUnsavedWork } from '../pwa/index.ts';
import { openDb } from '../storage/index.ts';
import { PlayedMinutesCard } from './PlayedMinutesCard.tsx';
import {
  MicError,
  type FinishedSession,
  type Listening,
  type ListeningState,
  type startListening,
} from './listener.ts';
import { createIndexedDbPlaySessionStore, type PlaySessionStore } from './playSessionStore.ts';

let counter = 0;
const uniqueName = () => `grajek-pm-card-test-${Date.now()}-${(counter += 1)}`;
const storeOn = (name: string) =>
  createIndexedDbPlaySessionStore((onClose) => openDb({ name, onClose }));

// Wednesday 2026-12-02: this week is 11-30 .. 12-06, last week 11-23 .. 11-29.
const NOW = () => new Date(2026, 11, 2, 12, 0);

function finishedSession(playedMs: number, totalMs = playedMs + 30_000): FinishedSession {
  return {
    startedAt: new Date(2026, 11, 2, 11, 0).toISOString(),
    endedAt: new Date(2026, 11, 2, 11, 0, 0, totalMs).toISOString(),
    day: '2026-12-02',
    playedMs,
    totalMs,
  };
}

function fakeListening(result: FinishedSession) {
  const subscribers = new Set<(s: ListeningState) => void>();
  let ended: FinishedSession | null = null;
  const state = (over: Partial<ListeningState> = {}): ListeningState => ({
    playing: false,
    playedMs: 0,
    elapsedMs: 0,
    finished: ended,
    ...over,
  });
  const emit = (s: ListeningState) => act(() => subscribers.forEach((cb) => cb(s)));
  const stop = vi.fn(() => {
    if (!ended) {
      ended = result;
      emit(state({ finished: ended }));
    }
    return ended;
  });
  const listening: Listening = {
    relearnRoom: vi.fn(),
    subscribe(cb) {
      subscribers.add(cb);
      cb(state());
      return () => subscribers.delete(cb);
    },
    stop,
  };
  return { listening, emit, state, stop };
}

function setup(result: FinishedSession = finishedSession(185_000)) {
  const name = uniqueName();
  const store = storeOn(name);
  const fake = fakeListening(result);
  const start = vi.fn<typeof startListening>(() => Promise.resolve(fake.listening));
  return { name, store, fake, start };
}

const renderCard = (store: PlaySessionStore, start: typeof startListening) =>
  render(<PlayedMinutesCard store={store} start={start} now={NOW} />);

describe('PlayedMinutesCard', () => {
  it('shows this-week and last-week minutes from the store', async () => {
    const { store, start } = setup();
    await store.save({ id: 'a', startedAt: 'x', endedAt: 'y', day: '2026-12-01', playedMs: 5 * 60_000, totalMs: 6 * 60_000 });
    await store.save({ id: 'b', startedAt: 'x', endedAt: 'y', day: '2026-11-25', playedMs: 90_000, totalMs: 100_000 });
    renderCard(store, start);

    expect(await screen.findByRole('heading', { name: 'Zagrane minuty' })).toBeInTheDocument();
    expect(screen.getByTestId('this-week')).toHaveTextContent('5 minut');
    expect(screen.getByTestId('last-week')).toHaveTextContent('1 minuta');
    expect(screen.getByRole('button', { name: 'Zacznij grać' })).toBeInTheDocument();
  });

  it('does not render when the totals cannot be loaded', async () => {
    const weekTotals = vi.fn(() => Promise.reject(new Error('no db')));
    const store: PlaySessionStore = { save: vi.fn(), weekTotals, previousSnapshotSession: vi.fn(() => Promise.resolve(null)), weekSessions: vi.fn(() => Promise.resolve([])) };
    const { container } = renderCard(store, vi.fn());
    await waitFor(() => expect(weekTotals).toHaveBeenCalled());
    await act(async () => {});
    expect(container).toBeEmptyDOMElement();
  });

  it('calls start inside the tap and moves to the listening state', async () => {
    const { store, start, fake } = setup();
    renderCard(store, start);
    fireEvent.click(await screen.findByRole('button', { name: 'Zacznij grać' }));
    expect(start).toHaveBeenCalledTimes(1);

    expect(await screen.findByText('Czekam na granie')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Skończ' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Zacznij grać' })).not.toBeInTheDocument();
    expect(hasUnsavedWork()).toBe(true);
    fake.stop();
    await waitFor(() => expect(hasUnsavedWork()).toBe(false));
  });

  it('shows "Słyszę, że grasz" and the played time as the stream advances', async () => {
    const { store, start, fake } = setup();
    renderCard(store, start);
    fireEvent.click(await screen.findByRole('button', { name: 'Zacznij grać' }));
    await screen.findByText('Czekam na granie');

    fake.emit(fake.state({ playing: true, playedMs: 42_000, elapsedMs: 70_000 }));
    expect(screen.getByText('Słyszę, że grasz')).toBeInTheDocument();
    expect(screen.getByText('Zagrane: 0:42 · Czas: 1:10')).toBeInTheDocument();

    fake.emit(fake.state({ playing: false, playedMs: 43_000, elapsedMs: 71_000 }));
    expect(screen.getByText('Czekam na granie')).toBeInTheDocument();
    fake.stop();
  });

  it('stop saves one session and refreshes the totals', async () => {
    const { store, start, fake, name } = setup(finishedSession(185_000));
    renderCard(store, start);
    expect(await screen.findByTestId('this-week')).toHaveTextContent('0 minut');
    fireEvent.click(screen.getByRole('button', { name: 'Zacznij grać' }));
    await screen.findByText('Czekam na granie');

    fireEvent.click(screen.getByRole('button', { name: 'Skończ' }));

    expect(await screen.findByText('Zapisane. Zagrane: 3 minuty.')).toBeInTheDocument();
    await waitFor(() => expect(screen.getByTestId('this-week')).toHaveTextContent('3 minuty'));
    expect(screen.getByRole('button', { name: 'Zacznij grać' })).toBeInTheDocument();
    const db = await openDb({ name });
    expect(await db.count('playSessions')).toBe(1);
    db.close();
    expect(fake.stop).toHaveBeenCalledTimes(1);
  });

  it('a denied microphone shows the message and saves nothing', async () => {
    const { store, name } = setup();
    const start = vi.fn<typeof startListening>(() => Promise.reject(new MicError('denied')));
    renderCard(store, start);
    fireEvent.click(await screen.findByRole('button', { name: 'Zacznij grać' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Nie mam dostępu do mikrofonu');
    expect(screen.getByRole('button', { name: 'Zacznij grać' })).toBeEnabled();
    const db = await openDb({ name });
    expect(await db.count('playSessions')).toBe(0);
    db.close();
  });

  it.each([
    ['unavailable', 'Nie znalazłem mikrofonu'],
    ['other', 'Nie udało się włączyć mikrofonu'],
  ] as const)('shows the %s message', async (kind, text) => {
    const { store } = setup();
    const start = vi.fn<typeof startListening>(() => Promise.reject(new MicError(kind)));
    renderCard(store, start);
    fireEvent.click(await screen.findByRole('button', { name: 'Zacznij grać' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(text);
  });

  it('a session with no playing heard saves nothing and says so', async () => {
    const { store, start, name } = setup(finishedSession(0, 20_000));
    renderCard(store, start);
    fireEvent.click(await screen.findByRole('button', { name: 'Zacznij grać' }));
    await screen.findByText('Czekam na granie');
    fireEvent.click(screen.getByRole('button', { name: 'Skończ' }));

    expect(await screen.findByText('Nie usłyszałem grania, więc nic nie zapisałem.')).toBeInTheDocument();
    expect(screen.getByTestId('this-week')).toHaveTextContent('0 minut');
    const db = await openDb({ name });
    expect(await db.count('playSessions')).toBe(0);
    db.close();
  });

  it('a hidden page finalizes the session once', async () => {
    const { store, start, fake, name } = setup();
    const save = vi.spyOn(store, 'save');
    renderCard(store, start);
    fireEvent.click(await screen.findByRole('button', { name: 'Zacznij grać' }));
    await screen.findByText('Czekam na granie');

    // The listener ends the session by itself (page hidden) and tells subscribers.
    const session = finishedSession(185_000);
    fake.emit(fake.state({ finished: session }));
    fake.emit(fake.state({ finished: session }));

    expect(await screen.findByText('Zapisane. Zagrane: 3 minuty.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Skończ' })).not.toBeInTheDocument();
    expect(save).toHaveBeenCalledTimes(1);
    const db = await openDb({ name });
    expect(await db.count('playSessions')).toBe(1);
    db.close();
  });

  it('offers to save again when saving fails, with the same session id', async () => {
    const { store, start, fake } = setup();
    const real = store.save.bind(store);
    const save = vi
      .spyOn(store, 'save')
      .mockRejectedValueOnce(new Error('disk full'))
      .mockImplementation(real);
    renderCard(store, start);
    fireEvent.click(await screen.findByRole('button', { name: 'Zacznij grać' }));
    await screen.findByText('Czekam na granie');
    fake.stop();

    expect(await screen.findByText('Nie udało się zapisać tej sesji.')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Zapisz jeszcze raz' }));
    expect(await screen.findByText('Zapisane. Zagrane: 3 minuty.')).toBeInTheDocument();
    expect(save).toHaveBeenCalledTimes(2);
    expect(save.mock.calls[1][0].id).toBe(save.mock.calls[0][0].id);
  });

  it('stops a running session when the card goes away', async () => {
    const { store, start, fake } = setup();
    const { unmount } = renderCard(store, start);
    fireEvent.click(await screen.findByRole('button', { name: 'Zacznij grać' }));
    await screen.findByText('Czekam na granie');
    unmount();
    expect(fake.stop).toHaveBeenCalledTimes(1);
  });
});
