import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DesignProvider } from '../design-choice/index.ts';
import type { ProfileStore } from '../profile/index.ts';
import { DograjScreen } from './DograjScreen.tsx';
import type { Playback } from './playback.ts';
import type { startTake, TakeSession, TakeState } from './session.ts';
import type { Take } from './take.ts';
import type { TakeStore } from './takeStore.ts';

afterEach(() => cleanup());

function baseState(over: Partial<TakeState> = {}): TakeState {
  return { phase: 'recording', elapsedMs: 4000, result: null, take: null, pcm: null, micError: null, playedMs: 0, ...over };
}

function fakeSession(initial: Partial<TakeState> = {}) {
  let state = baseState(initial);
  const subscribers = new Set<(s: TakeState) => void>();
  const push = (over: Partial<TakeState>) => {
    state = { ...state, ...over };
    act(() => subscribers.forEach((cb) => cb(state)));
  };
  const session: TakeSession = {
    state: () => state,
    subscribe(cb) {
      subscribers.add(cb);
      cb(state);
      return () => subscribers.delete(cb);
    },
    stop: vi.fn(),
  };
  return { session, push };
}

const noProfile = { load: () => Promise.resolve(null) } as unknown as ProfileStore;

function take(id: string): Take {
  return {
    id,
    createdAt: '2026-05-03T10:00:00.000Z',
    day: '2026-05-03',
    instrument: 'Gitara',
    base: { kind: 'backing', pieceId: 'wlazl-kotek', styleId: 'ska', bpm: 110, key: 0 },
    durationMs: 95_000,
    sampleRate: 48000,
    alignMs: 80,
  };
}

function setup(initial: Partial<TakeState> = {}, takes: Take[] = []) {
  const fake = fakeSession(initial);
  const start = vi.fn<typeof startTake>(() => fake.session);
  const playback: Playback = { stop: vi.fn(), ended: new Promise<void>(() => {}) };
  const play = vi.fn(() => playback);
  let rows = [...takes];
  const takeStore: TakeStore = {
    save: vi.fn(() => Promise.resolve()),
    list: vi.fn(() => Promise.resolve([...rows])),
    loadAudio: vi.fn(() => Promise.resolve(new ArrayBuffer(4))),
    remove: vi.fn((id: string) => {
      rows = rows.filter((t) => t.id !== id);
      return Promise.resolve();
    }),
  };
  const onBack = vi.fn();
  render(
    <DesignProvider initialDesign="atlas">
      <DograjScreen
        onBack={onBack}
        profileStore={noProfile}
        takeStore={takeStore}
        playSessionStore={{} as never}
        start={start}
        play={play}
      />
    </DesignProvider>,
  );
  return { ...fake, start, play, takeStore, onBack };
}

const tap = (name: string) => fireEvent.click(screen.getByRole('button', { name }));

describe('DograjScreen in the atlas design', () => {
  it('asks for the instrument with the atlas grid and a Wróć button', () => {
    const { onBack } = setup();
    expect(screen.getByRole('heading', { level: 1, name: 'Dograj się' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Gitara' })).toHaveClass('rounded-atlas-button');
    tap('Wróć');
    expect(onBack).toHaveBeenCalled();
  });

  it('shows the base choice, the instrument rows, the setup, the tip and Nagrywaj', async () => {
    setup();
    tap('Gitara');
    expect(screen.getByText('Twoja partia')).toBeInTheDocument();
    expect(screen.getByRole('radiogroup', { name: 'Do czego nagrywasz?' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Do podkładu' })).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByText('Instrument')).toBeInTheDocument();
    expect(screen.getByText('Nagrywasz do')).toBeInTheDocument();
    expect(screen.getByRole('radiogroup', { name: 'Styl' })).toBeInTheDocument();
    expect(screen.getByTestId('Tempo-value')).toBeInTheDocument();
    expect(screen.getByTestId('Tonacja-value')).toBeInTheDocument();
    expect(screen.getByText(/słuchawkach przewodowych/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Nagrywaj' })).toBeInTheDocument();
    expect(await screen.findByText('Nie masz jeszcze nagrań.')).toBeInTheDocument();
  });

  it('starts the take, shows the timer without setup controls and ends with Skończ', () => {
    const { start, session, push } = setup({ phase: 'preparing' });
    tap('Gitara');
    tap('Nagrywaj');
    expect(start).toHaveBeenCalledTimes(1);
    expect(screen.getByText('Przygotowuję podkład…')).toBeInTheDocument();
    push({ phase: 'recording', elapsedMs: 4000 });
    expect(screen.getByTestId('timer')).toHaveTextContent('Nagrywam: 0:04');
    expect(screen.queryAllByRole('radio')).toHaveLength(0);
    tap('Skończ');
    expect(session.stop).toHaveBeenCalled();
  });

  it('after the take offers listening, sharing and recording again', () => {
    const { play, push } = setup();
    tap('Gitara');
    tap('Nagrywaj');
    push({ phase: 'done', result: 'saved', take: take('t1'), pcm: new ArrayBuffer(8) });
    expect(screen.getByText('Nagranie zapisane na tym telefonie.')).toBeInTheDocument();
    tap('Odsłuchaj całość');
    expect(play).toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Zatrzymaj' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Udostępnij' })).toBeInTheDocument();
    tap('Nagraj jeszcze raz');
    expect(screen.getByRole('button', { name: 'Nagrywaj' })).toBeInTheDocument();
  });

  it('lists the kept takes and deletes one after confirmation', async () => {
    const { takeStore } = setup({}, [take('a')]);
    tap('Gitara');
    const item = await screen.findByRole('listitem');
    expect(within(item).getByText(/Gitara/)).toBeInTheDocument();
    fireEvent.click(within(item).getByRole('button', { name: 'Usuń' }));
    fireEvent.click(within(item).getByRole('button', { name: 'Tak, usuń' }));
    expect(takeStore.remove).toHaveBeenCalledWith('a');
    expect(await screen.findByText('Nie masz jeszcze nagrań.')).toBeInTheDocument();
  });

  it('shows the file input and the empty notice for a loaded recording', () => {
    setup();
    tap('Gitara');
    fireEvent.click(screen.getByRole('radio', { name: 'Do nagrania' }));
    expect(screen.getByTestId('track-file')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Nagrywaj' })).toBeDisabled();
  });
});
