import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { hasUnsavedWork } from '../pwa/index.ts';
import type { ProfileStore } from '../profile/index.ts';
import { GrajScreen } from './GrajScreen.tsx';
import type { ChordHint } from './hints/index.ts';
import type { Snapshot } from '../snapshot/index.ts';
import type { GrajSession, GrajState, startGraj } from './session.ts';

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
    hint: null,
    heard: false,
    playedMs: 0,
    elapsedMs: 0,
    mic: 'listening',
    settings: { styleId: 'pop', bpm: 100, key: 0 },
    game: { on: false, turn: null },
    output: 'speaker',
    tempo: { status: 'listening', bpm: null },
    result: null,
    failedRecord: null,
    snapshot: null,
    ...over,
  };
}

function fakeSession(initial: Partial<GrajState> = {}) {
  let state = baseState(initial);
  const subscribers = new Set<(s: GrajState) => void>();
  const push = (over: Partial<GrajState>) => {
    state = { ...state, ...over };
    act(() => subscribers.forEach((cb) => cb(state)));
  };
  const session: GrajSession = {
    state: () => state,
    subscribe(cb) {
      subscribers.add(cb);
      cb(state);
      return () => subscribers.delete(cb);
    },
    setStyle: vi.fn((styleId: string) => push({ settings: { ...state.settings, styleId } })),
    setTempo: vi.fn((bpm: number) => push({ settings: { ...state.settings, bpm } })),
    setKey: vi.fn((key: number) => push({ settings: { ...state.settings, key } })),
    setGame: vi.fn((on: boolean) => push({ game: { on, turn: null } })),
    setOutput: vi.fn((output) => push({ output })),
    stop: vi.fn(),
    retrySave: vi.fn(),
  };
  return { session, push };
}

const noProfile: ProfileStore = {
  load: () => Promise.resolve(null),
} as unknown as ProfileStore;

function setup(initial: Partial<GrajState> = {}, profileStore: ProfileStore = noProfile) {
  const fake = fakeSession(initial);
  const start = vi.fn<typeof startGraj>(() => fake.session);
  const onBack = vi.fn();
  render(<GrajScreen onBack={onBack} profileStore={profileStore} start={start} />);
  return { ...fake, start, onBack };
}

const tap = (name: string) => fireEvent.click(screen.getByRole('button', { name }));

describe('GrajScreen instrument choice', () => {
  it('shows large instrument buttons and starts the session on a tap', async () => {
    const { start } = setup();
    expect(screen.getByRole('heading', { name: 'Graj' })).toBeInTheDocument();
    tap('Gitara');
    expect(start).toHaveBeenCalledTimes(1);
    expect(start.mock.calls[0][0]).toMatchObject({ instrument: 'Gitara' });
    expect(await screen.findByTestId('chord')).toHaveTextContent('C');
  });

  it('puts the profile instruments first', async () => {
    const profile = {
      load: () =>
        Promise.resolve({ instruments: [{ id: '1', name: 'Skrzypce', createdAt: '' }] }),
    } as unknown as ProfileStore;
    setup({}, profile);
    await waitFor(() => {
      const labels = screen.getAllByRole('button').map((b) => b.textContent);
      expect(labels[0]).toBe('🎻Skrzypce');
    });
  });

  it('keeps the default order when the profile fails to load', async () => {
    const failing = { load: () => Promise.reject(new Error('db')) } as unknown as ProfileStore;
    setup({}, failing);
    await Promise.resolve();
    expect(screen.getAllByRole('button')[0]).toHaveTextContent('Pianino');
  });

  it('has no melody check button unless the shell offers one', () => {
    setup();
    expect(screen.queryByRole('button', { name: 'Sprawdź melodię' })).not.toBeInTheDocument();
  });

  it('opens the melody check from the picker without starting a session or a sound', () => {
    const fake = fakeSession();
    const start = vi.fn<typeof startGraj>(() => fake.session);
    const onCheckMelody = vi.fn();
    render(<GrajScreen onBack={vi.fn()} onCheckMelody={onCheckMelody} profileStore={noProfile} start={start} />);
    const buttons = screen.getAllByRole('button').map((b) => b.textContent);
    // Below the instrument grid, above "Wróć".
    expect(buttons.at(-2)).toBe('Sprawdź melodię');
    expect(buttons.at(-1)).toBe('Wróć');
    tap('Sprawdź melodię');
    expect(onCheckMelody).toHaveBeenCalledTimes(1);
    expect(start).not.toHaveBeenCalled();
  });

  it('goes back from the choice', () => {
    const { onBack } = setup();
    tap('Wróć');
    expect(onBack).toHaveBeenCalledTimes(1);
  });
});

describe('GrajScreen session', () => {
  const begin = async (initial: Partial<GrajState> = {}) => {
    const ctx = setup(initial);
    tap('Gitara');
    await screen.findByTestId('chord');
    return ctx;
  };

  it('shows the chord and follows its changes', async () => {
    const { push } = await begin();
    expect(screen.getByTestId('chord')).toHaveTextContent('C');
    push({ chord: 'G7' });
    expect(screen.getByTestId('chord')).toHaveTextContent('G7');
  });

  it('calls the session for style, tempo and key and shows the new values', async () => {
    const { session } = await begin();
    fireEvent.click(screen.getByRole('radio', { name: 'Skocznie' }));
    expect(session.setStyle).toHaveBeenCalledWith('ska');
    expect(screen.getByRole('radio', { name: 'Skocznie' })).toHaveAttribute('aria-checked', 'true');

    tap('Szybciej');
    expect(session.setTempo).toHaveBeenCalledWith(105);
    expect(screen.getByTestId('Tempo-value')).toHaveTextContent('105 BPM');
    tap('Wolniej');
    expect(session.setTempo).toHaveBeenLastCalledWith(100);

    tap('Tonacja wyżej');
    expect(session.setKey).toHaveBeenCalledWith(1);
    expect(screen.getByTestId('Tonacja-value')).toHaveTextContent('Des-dur');
  });

  it('stops stepping at the ends of the ranges', async () => {
    await begin({ settings: { styleId: 'pop', bpm: 60, key: 0 } });
    expect(screen.getByRole('button', { name: 'Wolniej' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Tonacja niżej' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Szybciej' })).toBeEnabled();
  });

  it('shows the live heard state and played time', async () => {
    const { push } = await begin();
    expect(screen.getByText('Czekam na granie')).toBeInTheDocument();
    push({ heard: true, playedMs: 65_000, elapsedMs: 70_000 });
    expect(screen.getByText('Słyszę, że grasz')).toBeInTheDocument();
    expect(screen.getByText('Zagrane: 1:05 · Czas: 1:10')).toBeInTheDocument();
  });

  it('says minutes are not counted when the microphone is refused, with the music still on', async () => {
    await begin({ mic: 'denied' });
    expect(screen.getByText(/Podkład gra, ale minuty nie są liczone/)).toBeInTheDocument();
    expect(screen.getByTestId('chord')).toBeInTheDocument();
  });

  it('stops the session on Skończ and shows the saved message', async () => {
    const { session, push } = await begin();
    tap('Skończ');
    expect(session.stop).toHaveBeenCalledTimes(1);
    push({ phase: 'ended', result: 'saved', playedMs: 185_000, mic: 'listening' });
    expect(screen.getByText('Zapisane. Zagrane: 3 minuty.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Skończ' })).not.toBeInTheDocument();
  });

  it('says nothing was saved when no playing was heard', async () => {
    const { push } = await begin();
    push({ phase: 'ended', result: 'no-playing' });
    expect(screen.getByText('Nie usłyszałem grania, więc nic nie zapisałem.')).toBeInTheDocument();
  });

  it('offers a retry when the save failed', async () => {
    const { session, push } = await begin();
    push({ phase: 'ended', result: 'save-failed' });
    expect(screen.getByRole('alert')).toHaveTextContent('Nie udało się zapisać tej sesji.');
    tap('Zapisz jeszcze raz');
    expect(session.retrySave).toHaveBeenCalledTimes(1);
  });

  it('shows the snapshot card between the saved message and the buttons', async () => {
    const { push } = await begin();
    expect(screen.queryByRole('region', { name: 'Migawka' })).not.toBeInTheDocument();
    push({ phase: 'ended', result: 'saved', playedMs: 185_000, snapshot: SNAPSHOT });
    const card = screen.getByRole('region', { name: 'Migawka' });
    expect(within(card).getByText('Napisane przez program na Twoim telefonie')).toBeInTheDocument();
    expect(within(card).getByText('3 minuty')).toBeInTheDocument();
    const saved = screen.getByText('Zapisane. Zagrane: 3 minuty.');
    const again = screen.getByRole('button', { name: 'Graj jeszcze raz' });
    expect(saved.compareDocumentPosition(card) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(card.compareDocumentPosition(again) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('keeps the card and the retry button on a failed save', async () => {
    const { session, push } = await begin();
    push({ phase: 'ended', result: 'save-failed', playedMs: 185_000, snapshot: SNAPSHOT });
    expect(screen.getByRole('region', { name: 'Migawka' })).toBeInTheDocument();
    tap('Zapisz jeszcze raz');
    expect(session.retrySave).toHaveBeenCalledTimes(1);
  });

  it('shows no card without a snapshot', async () => {
    const { push } = await begin();
    push({ phase: 'ended', result: 'saved', playedMs: 185_000, snapshot: null });
    expect(screen.queryByRole('region', { name: 'Migawka' })).not.toBeInTheDocument();
    push({ phase: 'ended', result: 'no-playing' });
    expect(screen.queryByRole('region', { name: 'Migawka' })).not.toBeInTheDocument();
  });

  it('holds back an app update only while playing', async () => {
    const { push } = await begin();
    expect(hasUnsavedWork()).toBe(true);
    push({ phase: 'ended', result: 'no-playing' });
    expect(hasUnsavedWork()).toBe(false);
  });

  it('stops the session on unmount', async () => {
    const { session } = await begin();
    cleanup();
    expect(session.stop).toHaveBeenCalled();
    expect(hasUnsavedWork()).toBe(false);
  });

  it('plays again from the end screen', async () => {
    const { push, start } = await begin();
    push({ phase: 'ended', result: 'no-playing' });
    tap('Graj jeszcze raz');
    expect(await screen.findByText('Na czym grasz?')).toBeInTheDocument();
    tap('Pianino');
    expect(start).toHaveBeenCalledTimes(2);
  });
});

describe('GrajScreen tempo', () => {
  async function begin(initial: Partial<GrajState> = {}) {
    const fake = setup(initial);
    tap('Gitara');
    await screen.findByTestId('chord');
    return fake;
  }
  const meter = () => screen.getByRole('region', { name: 'Twoje tempo' });

  it('shows the tempo component under the chord, with the backing on the speaker and no number', async () => {
    await begin();
    expect(meter()).toBeInTheDocument();
    expect(within(meter()).getByRole('radio', { name: 'Głośnik' })).toHaveAttribute('aria-checked', 'true');
    expect(within(meter()).getAllByRole('radio').map((r) => r.textContent)).toEqual([
      'Głośnik',
      'Słuchawki',
      'Bez podkładu',
    ]);
    expect(screen.queryByTestId('live-tempo')).toBeNull();
    expect(within(meter()).getByText(/Załóż słuchawki albo wyłącz podkład/)).toBeInTheDocument();
  });

  it('asks the session for the choice and shows the reading next to the set tempo in headphones', async () => {
    const { session, push } = await begin();
    fireEvent.click(within(meter()).getByRole('radio', { name: 'Słuchawki' }));
    expect(session.setOutput).toHaveBeenCalledWith('headphones');
    expect(within(meter()).getByRole('radio', { name: 'Słuchawki' })).toHaveAttribute('aria-checked', 'true');
    push({ tempo: { status: 'listening', bpm: 92 } });
    expect(screen.getByTestId('live-tempo')).toHaveTextContent('92 BPM');
    expect(within(meter()).getByText('Ustawione: 100 BPM')).toBeInTheDocument();
  });

  it('follows the set tempo on the screen', async () => {
    const { push } = await begin({ output: 'headphones' });
    push({ settings: { styleId: 'pop', bpm: 110, key: 0 } });
    expect(within(meter()).getByText('Ustawione: 110 BPM')).toBeInTheDocument();
  });

  it('says to play while no tempo is clear', async () => {
    await begin({ output: 'off', tempo: { status: 'listening', bpm: null } });
    expect(within(meter()).getByRole('status')).toHaveTextContent('Graj, a złapię tempo.');
    expect(screen.queryByTestId('live-tempo')).toBeNull();
  });

  it('hides the answer-game button while the backing is off, and keeps every other control', async () => {
    const { push } = await begin();
    expect(screen.getByRole('button', { name: 'Zagraj odpowiedź' })).toBeInTheDocument();
    push({ output: 'off' });
    expect(screen.queryByRole('button', { name: 'Zagraj odpowiedź' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Skończ' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Szybciej' })).toBeInTheDocument();
    push({ output: 'headphones' });
    expect(screen.getByRole('button', { name: 'Zagraj odpowiedź' })).toBeInTheDocument();
  });

  it('shows the usual microphone explanation when the microphone is refused, and Graj keeps working', async () => {
    await begin({ output: 'headphones', mic: 'denied', tempo: { status: 'denied', bpm: null } });
    expect(within(meter()).getByRole('status')).toHaveTextContent(/mikrofon/i);
    expect(screen.getByTestId('chord')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Skończ' })).toBeEnabled();
  });
});

describe('GrajScreen answer game', () => {
  async function begin() {
    const fake = setup();
    tap('Gitara');
    await screen.findByTestId('chord');
    return fake;
  }

  it('toggles the game on and off with the button', async () => {
    const { session } = await begin();
    expect(screen.queryByTestId('answer-turn')).toBeNull();
    expect(screen.getByRole('button', { name: 'Zagraj odpowiedź' })).toHaveAttribute('aria-pressed', 'false');
    tap('Zagraj odpowiedź');
    expect(session.setGame).toHaveBeenCalledWith(true);
    expect(screen.getByRole('button', { name: 'Koniec zabawy' })).toHaveAttribute('aria-pressed', 'true');
    tap('Koniec zabawy');
    expect(session.setGame).toHaveBeenLastCalledWith(false);
    expect(screen.queryByTestId('answer-turn')).toBeNull();
  });

  it('says to listen before the first call and during a call, and to answer on the answer turn', async () => {
    const { push } = await begin();
    push({ game: { on: true, turn: null } });
    expect(screen.getByTestId('answer-turn')).toHaveTextContent('Posłuchaj…');
    push({ game: { on: true, turn: 'call' } });
    expect(screen.getByTestId('answer-turn')).toHaveTextContent('Posłuchaj…');
    push({ game: { on: true, turn: 'answer' } });
    expect(screen.getByTestId('answer-turn')).toHaveTextContent('Twoja kolej! Odpowiedz po swojemu');
    expect(screen.getByText('Nie ma dobrych ani złych odpowiedzi.')).toBeInTheDocument();
  });

  it('shows no game UI after Stop', async () => {
    const { push } = await begin();
    push({ game: { on: true, turn: 'answer' } });
    push({ phase: 'ended', result: 'saved', playedMs: 60_000 });
    expect(screen.queryByTestId('answer-turn')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Koniec zabawy' })).toBeNull();
  });
});

describe('GrajScreen note hints', () => {
  const pitched = (over: Partial<Extract<ChordHint, { kind: 'pitched' }>> = {}): ChordHint => ({
    kind: 'pitched',
    tones: ['C', 'E', 'G'],
    extras: ['D', 'A'],
    writtenKey: 'C-dur',
    transposed: false,
    known: true,
    ...over,
  });
  const texts = (testId: string) =>
    Array.from(screen.getByTestId(testId).querySelectorAll('li')).map((item) => item.textContent);
  const begin = async (hint: ChordHint | null, instrument = 'Pianino') => {
    const ctx = setup({ hint });
    tap(instrument);
    await screen.findByTestId('chord');
    return ctx;
  };

  it('shows the chord tones and the extra notes in a named region', async () => {
    await begin(pitched());
    expect(screen.getByRole('region', { name: 'Dźwięki do tego akordu' })).toBeInTheDocument();
    expect(screen.getByText('Najlepiej pasują')).toBeInTheDocument();
    expect(screen.getByText('Pasują też')).toBeInTheDocument();
    expect(texts('hint-tones')).toEqual(['C', 'E', 'G']);
    expect(texts('hint-extras')).toEqual(['D', 'A']);
  });

  it('follows the hint when the chord changes', async () => {
    const { push } = await begin(pitched());
    push({ hint: pitched({ tones: ['G', 'H', 'D', 'F'], extras: ['A', 'E'] }) });
    expect(texts('hint-tones')).toEqual(['G', 'H', 'D', 'F']);
  });

  it('shows the written key line only for a transposed instrument', async () => {
    await begin(pitched({ tones: ['D', 'Fis', 'A'], extras: ['E', 'H'], writtenKey: 'D-dur', transposed: true, tuning: 'strój B' }), 'Trąbka');
    expect(screen.getByTestId('hint-key')).toHaveTextContent('Zapis dla instrumentu Trąbka (strój B): D-dur');
    cleanup();
    await begin(pitched());
    expect(screen.queryByTestId('hint-key')).toBeNull();
  });

  it('tells a drummer there are no pitches and any rhythm fits', async () => {
    await begin({ kind: 'unpitched' }, 'Perkusja');
    expect(screen.getByText(/dowolny rytm/)).toBeInTheDocument();
    expect(screen.queryByTestId('hint-tones')).toBeNull();
  });

  it('says concert pitch is shown for an unknown instrument', async () => {
    await begin(pitched({ known: false }), 'Inny instrument');
    expect(screen.getByText(/zapis koncertowy/)).toBeInTheDocument();
  });

  it('shows no panel before the first chord', async () => {
    await begin(null);
    expect(screen.queryByRole('region', { name: 'Dźwięki do tego akordu' })).toBeNull();
  });

  it('removes the panel after Stop', async () => {
    const { push } = await begin(pitched());
    push({ phase: 'ended', result: 'saved', playedMs: 60_000 });
    expect(screen.queryByRole('region', { name: 'Dźwięki do tego akordu' })).toBeNull();
  });

  it('never judges a note and says none is wrong', async () => {
    await begin(pitched());
    const text = screen.getByRole('region', { name: 'Dźwięki do tego akordu' }).textContent ?? '';
    expect(text).toMatch(/każdy dźwięk jest w porządku/);
    expect(text).not.toMatch(/błęd|błąd|źle|zły|fałsz|pomyłk|niepoprawn|nie pasuje/i);
  });
});
