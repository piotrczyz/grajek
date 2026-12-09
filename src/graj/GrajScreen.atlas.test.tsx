import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DesignProvider } from '../design-choice/index.ts';
import type { ProfileStore } from '../profile/index.ts';
import type { Snapshot } from '../snapshot/index.ts';
import { GrajScreen } from './GrajScreen.tsx';
import type { GrajSession, GrajState, startGraj } from './session.ts';

afterEach(cleanup);

const SNAPSHOT: Snapshot = {
  v: 1,
  tempo: { mainBpm: 100, minBpm: 100, maxBpm: 100 },
  notes: { status: 'minutes-only' },
  change: null,
  suggestion: { id: 'other-style' },
};

function baseState(over: Partial<GrajState> = {}): GrajState {
  return {
    phase: 'playing',
    chord: 'C',
    nextChord: 'G7',
    hint: null,
    heard: false,
    playedMs: 0,
    elapsedMs: 0,
    mic: 'listening',
    settings: { styleId: 'pop', bpm: 100, key: 0 },
    game: { on: false, turn: null },
    result: null,
    failedRecord: null,
    snapshot: null,
    ...over,
  };
}

function setup(initial: Partial<GrajState> = {}) {
  const state = baseState(initial);
  const subscribers = new Set<(s: GrajState) => void>();
  const session: GrajSession = {
    state: () => state,
    subscribe(cb) {
      subscribers.add(cb);
      cb(state);
      return () => subscribers.delete(cb);
    },
    setStyle: vi.fn(),
    setTempo: vi.fn(),
    setKey: vi.fn(),
    setGame: vi.fn(),
    stop: vi.fn(),
    retrySave: vi.fn(),
  };
  const start = vi.fn<typeof startGraj>(() => session);
  const onBack = vi.fn();
  const onCheckMelody = vi.fn();
  const profileStore = { load: () => Promise.resolve(null) } as unknown as ProfileStore;
  render(
    <DesignProvider initialDesign="atlas">
      <GrajScreen onBack={onBack} onCheckMelody={onCheckMelody} profileStore={profileStore} start={start} />
    </DesignProvider>,
  );
  return { session, start, onBack, onCheckMelody };
}

describe('GrajScreen in the atlas design', () => {
  it('picks an instrument with one tap and offers the melody check and Wróć', () => {
    const { start, onBack, onCheckMelody } = setup();
    expect(screen.getByRole('heading', { name: 'Graj' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Sprawdź melodię' }));
    expect(onCheckMelody).toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Wróć' }));
    expect(onBack).toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: /Gitara/ }));
    expect(start.mock.calls[0][0]).toMatchObject({ instrument: 'Gitara' });
  });

  it('plays: chord, hint, style, tempo and key steppers keep their ids and names', () => {
    const { session, onBack } = setup({
      hint: { kind: 'pitched', tones: ['C', 'E', 'G'], extras: ['D'], transposed: true, writtenKey: 'D-dur', tuning: 'strój B', known: true },
    });
    fireEvent.click(screen.getByRole('button', { name: /Gitara/ }));
    expect(screen.getByTestId('chord')).toHaveTextContent('C');
    expect(within(screen.getByTestId('hint-tones')).getAllByRole('listitem').map((li) => li.textContent)).toEqual(['C', 'E', 'G']);
    expect(screen.getByTestId('hint-extras')).toBeInTheDocument();
    expect(screen.getByTestId('hint-key')).toHaveTextContent('D-dur');
    expect(screen.getByTestId('Tempo-value')).toHaveTextContent('100 BPM');
    expect(screen.getByTestId('Tonacja-value')).toHaveTextContent('C');
    fireEvent.click(screen.getByRole('button', { name: 'Szybciej' }));
    expect(session.setTempo).toHaveBeenCalledWith(105);
    fireEvent.click(screen.getByRole('button', { name: 'Tonacja wyżej' }));
    expect(session.setKey).toHaveBeenCalledWith(1);
    fireEvent.click(screen.getByRole('radio', { name: 'Skocznie' }));
    expect(session.setStyle).toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Skończ' }));
    expect(session.stop).toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Wróć' }));
    expect(session.stop).toHaveBeenCalledTimes(2);
    expect(onBack).toHaveBeenCalled();
  });

  it('shows whose turn it is in the answer game', () => {
    setup({ game: { on: true, turn: 'answer' } });
    fireEvent.click(screen.getByRole('button', { name: /Gitara/ }));
    expect(screen.getByTestId('answer-turn')).toHaveTextContent('Twoja kolej! Odpowiedz po swojemu');
    expect(screen.getByRole('button', { name: 'Koniec zabawy' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('ends with the saved message, the snapshot and the way back', () => {
    const { onBack } = setup({ phase: 'ended', result: 'saved', playedMs: 4 * 60_000, snapshot: SNAPSHOT });
    fireEvent.click(screen.getByRole('button', { name: /Gitara/ }));
    expect(screen.getByText(/Zapisane\. Zagrane:/)).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Migawka' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Graj jeszcze raz' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Wróć' }));
    expect(onBack).toHaveBeenCalled();
  });

  it('scrolls the ended view into view, like the poster', () => {
    const scrollIntoView = vi.fn();
    Element.prototype.scrollIntoView = scrollIntoView;
    setup({ phase: 'ended', result: 'saved', playedMs: 60_000 });
    fireEvent.click(screen.getByRole('button', { name: /Gitara/ }));
    expect(scrollIntoView).toHaveBeenCalledWith({ block: 'start' });
    delete (Element.prototype as { scrollIntoView?: unknown }).scrollIntoView;
  });

  it('shows no empty status box when saving failed', () => {
    setup({ phase: 'ended', result: 'save-failed', playedMs: 60_000 });
    fireEvent.click(screen.getByRole('button', { name: /Gitara/ }));
    expect(screen.getByRole('alert')).toHaveTextContent('Nie udało się zapisać');
    expect(screen.getByRole('status').getAttribute('class')).toBeNull(); // the invisible live region, not a padded box
    expect(screen.getByRole('button', { name: 'Zapisz jeszcze raz' })).toBeInTheDocument();
  });
});
