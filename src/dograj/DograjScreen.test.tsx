import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ProfileStore } from '../profile/index.ts';
import { hasUnsavedWork } from '../pwa/index.ts';
import { DograjScreen } from './DograjScreen.tsx';
import { NO_TEMPO } from '../tempo/index.ts';
import type { Playback } from './playback.ts';
import type { startTake, TakeSession, TakeState } from './session.ts';
import type { Take } from './take.ts';
import type { TakeStore } from './takeStore.ts';

afterEach(() => cleanup());

function baseState(over: Partial<TakeState> = {}): TakeState {
  return {
    phase: 'recording',
    elapsedMs: 4000,
    result: null,
    take: null,
    pcm: null,
    micError: null,
    playedMs: 0,
    tempo: NO_TEMPO,
    ...over,
  };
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

function take(id: string, createdAt: string, instrument = 'Gitara'): Take {
  return {
    id,
    createdAt,
    day: createdAt.slice(0, 10),
    instrument,
    base: { kind: 'backing', pieceId: 'wlazl-kotek', styleId: 'ska', bpm: 110, key: 0 },
    durationMs: 95_000,
    sampleRate: 48000,
    alignMs: 80,
  };
}

function fakeTakeStore(initial: Take[] = []) {
  let rows = [...initial];
  const store: TakeStore = {
    save: vi.fn(() => Promise.resolve()),
    list: vi.fn(() => Promise.resolve([...rows])),
    loadAudio: vi.fn(() => Promise.resolve(new ArrayBuffer(4))),
    remove: vi.fn((id: string) => {
      rows = rows.filter((t) => t.id !== id);
      return Promise.resolve();
    }),
  };
  return store;
}

function setup(initial: Partial<TakeState> = {}, takes: Take[] = []) {
  const fake = fakeSession(initial);
  const start = vi.fn<typeof startTake>(() => fake.session);
  const playback: Playback = { stop: vi.fn(), ended: new Promise<void>(() => {}) };
  const play = vi.fn(() => playback);
  const takeStore = fakeTakeStore(takes);
  const onBack = vi.fn();
  render(
    <DograjScreen
      onBack={onBack}
      profileStore={noProfile}
      takeStore={takeStore}
      playSessionStore={{} as never}
      start={start}
      play={play}
    />,
  );
  return { ...fake, start, play, playback, takeStore, onBack };
}

const tap = (name: string) => fireEvent.click(screen.getByRole('button', { name }));

describe('DograjScreen setup flow', () => {
  it('asks for the instrument first, then shows the setup, the tip, Nagrywaj and the takes', async () => {
    setup();
    expect(screen.getByRole('heading', { name: 'Dograj się' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Nagrywaj' })).toBeNull();
    tap('Gitara');
    expect(screen.getByRole('radiogroup', { name: 'Styl' })).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Tempo' })).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Tonacja' })).toBeInTheDocument();
    expect(screen.getByText(/słuchawkach przewodowych/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Nagrywaj' })).toBeInTheDocument();
    expect(await screen.findByText('Nie masz jeszcze nagrań.')).toBeInTheDocument();
  });

  it('starts recording with the chosen instrument and settings inside the tap', () => {
    const { start } = setup();
    tap('Gitara');
    tap('Szybciej');
    tap('Tonacja wyżej');
    tap('Nagrywaj');
    expect(start).toHaveBeenCalledTimes(1);
    expect(start.mock.calls[0][0]).toMatchObject({
      instrument: 'Gitara',
      base: { kind: 'backing', styleId: 'pop', bpm: 105, key: 1 },
    });
  });

  it('goes back from the instrument choice', () => {
    const { onBack } = setup();
    tap('Wróć');
    expect(onBack).toHaveBeenCalledTimes(1);
  });
});

describe('DograjScreen while recording', () => {
  it('locks the controls, shows the timer and ends the take with Skończ', () => {
    const { session } = setup({ phase: 'recording', elapsedMs: 65_000 });
    tap('Gitara');
    tap('Nagrywaj');
    expect(screen.getByTestId('timer')).toHaveTextContent('1:05');
    for (const name of ['Wolniej', 'Szybciej', 'Tonacja niżej', 'Tonacja wyżej']) {
      expect(screen.getByRole('button', { name })).toBeDisabled();
    }
    for (const radio of screen.getAllByRole('radio')) expect(radio).toBeDisabled();
    expect(screen.queryByRole('button', { name: 'Nagrywaj' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Wróć' })).toBeNull();
    expect(hasUnsavedWork()).toBe(true);
    tap('Skończ');
    expect(session.stop).toHaveBeenCalledTimes(1);
  });

  it('shows the preparing and count-in states', () => {
    const { push } = setup({ phase: 'preparing' });
    tap('Gitara');
    tap('Nagrywaj');
    expect(screen.getByText('Przygotowuję podkład…')).toBeInTheDocument();
    push({ phase: 'count-in' });
    expect(screen.getByText('Odliczam jeden takt…')).toBeInTheDocument();
  });

  it('releases the unsaved-work hold when the take is done', () => {
    const { push } = setup({ phase: 'recording' });
    tap('Gitara');
    tap('Nagrywaj');
    expect(hasUnsavedWork()).toBe(true);
    push({ phase: 'done', result: 'too-short' });
    expect(hasUnsavedWork()).toBe(false);
  });

  it('ends a running take when the screen is left', () => {
    const { session } = setup({ phase: 'recording' });
    tap('Gitara');
    tap('Nagrywaj');
    cleanup();
    expect(session.stop).toHaveBeenCalled();
  });

  it('says recording could not be prepared, not that the microphone failed', () => {
    const { push } = setup({ phase: 'preparing' });
    tap('Gitara');
    tap('Nagrywaj');
    push({ phase: 'prepare-failed' });
    expect(screen.getByRole('alert')).toHaveTextContent('Nie udało się przygotować nagrywania');
    expect(screen.getByRole('alert')).not.toHaveTextContent('mikrofon');
    expect(screen.getByRole('button', { name: 'Nagrywaj' })).toBeInTheDocument();
  });

  it('returns to the setup view when a take is cancelled while preparing', () => {
    const { push } = setup({ phase: 'preparing' });
    tap('Gitara');
    tap('Nagrywaj');
    push({ phase: 'finishing' });
    expect(screen.getByRole('button', { name: 'Skończ' })).toBeDisabled();
    push({ phase: 'done', result: null });
    expect(screen.getByRole('button', { name: 'Nagrywaj' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Nagraj jeszcze raz' })).toBeNull();
  });

  it('explains a refused microphone in the Graj wording and allows trying again', () => {
    const { push } = setup({ phase: 'preparing' });
    tap('Gitara');
    tap('Nagrywaj');
    push({ phase: 'mic-failed', micError: 'denied' });
    expect(screen.getByRole('alert')).toHaveTextContent('Nie mam dostępu do mikrofonu');
    expect(screen.getByRole('button', { name: 'Wróć' })).toBeInTheDocument();
  });
});

describe('DograjScreen after a take', () => {
  const recorded = take('new', '2026-12-08T18:00:00.000Z');

  it('offers to listen to the whole and to record again, and plays the take', () => {
    const { push, play } = setup();
    tap('Gitara');
    tap('Nagrywaj');
    push({ phase: 'done', result: 'saved', take: recorded, pcm: new ArrayBuffer(4) });
    expect(screen.getByRole('button', { name: 'Nagraj jeszcze raz' })).toBeInTheDocument();
    tap('Odsłuchaj całość');
    expect(play).toHaveBeenCalledTimes(1);
    expect((play.mock.calls[0] as unknown[])[0]).toBe(recorded);
    expect(screen.getByRole('button', { name: 'Zatrzymaj' })).toBeInTheDocument();
  });

  it('tells about a failed save and still allows listening', () => {
    const { push, play } = setup();
    tap('Gitara');
    tap('Nagrywaj');
    push({ phase: 'done', result: 'save-failed', take: recorded, pcm: new ArrayBuffer(4) });
    expect(screen.getByRole('alert')).toHaveTextContent('Nie udało się zapisać nagrania');
    tap('Odsłuchaj całość');
    expect(play).toHaveBeenCalledTimes(1);
  });

  it('says a too-short take was not saved and offers only another recording', () => {
    const { push } = setup();
    tap('Gitara');
    tap('Nagrywaj');
    push({ phase: 'done', result: 'too-short' });
    expect(screen.getByText(/krótsze niż odliczanie/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Odsłuchaj całość' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Nagraj jeszcze raz' })).toBeInTheDocument();
  });

  it('goes back to the setup on Nagraj jeszcze raz', () => {
    const { push } = setup();
    tap('Gitara');
    tap('Nagrywaj');
    push({ phase: 'done', result: 'saved', take: recorded, pcm: new ArrayBuffer(4) });
    tap('Nagraj jeszcze raz');
    expect(screen.getByRole('button', { name: 'Nagrywaj' })).toBeInTheDocument();
  });
});

describe('DograjScreen saved takes', () => {
  const older = take('old', '2026-12-01T10:00:00.000Z', 'Flet');
  const newer = take('new', '2026-12-05T10:00:00.000Z');

  it('lists the takes in the order the store gives them, newest first, with style, tempo, instrument and length', async () => {
    setup({}, [newer, older]);
    tap('Gitara');
    const items = await screen.findAllByRole('listitem');
    expect(items).toHaveLength(2);
    expect(items[0]).toHaveTextContent('Gitara');
    expect(items[0]).toHaveTextContent('Skocznie');
    expect(items[0]).toHaveTextContent('110 BPM');
    expect(items[0]).toHaveTextContent('1:35');
    expect(items[1]).toHaveTextContent('Flet');
  });

  it('plays a saved take, loading its audio from the store', async () => {
    const { play, takeStore } = setup({}, [newer]);
    tap('Gitara');
    const item = await screen.findByRole('listitem');
    fireEvent.click(within(item).getByRole('button', { name: 'Odsłuchaj całość' }));
    expect(play).toHaveBeenCalledTimes(1);
    const loadPcm = (play.mock.calls[0] as unknown[])[1] as () => Promise<ArrayBuffer | null>;
    await loadPcm();
    expect(takeStore.loadAudio).toHaveBeenCalledWith('new');
  });

  it('asks for confirmation before deleting, and removes the take on yes', async () => {
    const { takeStore } = setup({}, [newer, older]);
    tap('Gitara');
    const first = (await screen.findAllByRole('listitem'))[0];
    fireEvent.click(within(first).getByRole('button', { name: 'Usuń' }));
    expect(takeStore.remove).not.toHaveBeenCalled();
    fireEvent.click(within(first).getByRole('button', { name: 'Tak, usuń' }));
    expect(takeStore.remove).toHaveBeenCalledWith('new');
    await waitFor(() => expect(screen.getAllByRole('listitem')).toHaveLength(1));
  });

  it('keeps the take when the deletion is declined', async () => {
    const { takeStore } = setup({}, [newer]);
    tap('Gitara');
    const item = await screen.findByRole('listitem');
    fireEvent.click(within(item).getByRole('button', { name: 'Usuń' }));
    fireEvent.click(within(item).getByRole('button', { name: 'Zostaw' }));
    expect(takeStore.remove).not.toHaveBeenCalled();
    expect(within(item).getByRole('button', { name: 'Usuń' })).toBeInTheDocument();
  });
});

describe('DograjScreen tempo', () => {
  const meter = () => screen.getByRole('region', { name: 'Twoje tempo' });

  it('offers only the speaker and headphones, the speaker chosen, and shows no number on it', () => {
    setup();
    tap('Gitara');
    const radios = within(meter()).getAllByRole('radio');
    expect(radios.map((radio) => radio.textContent)).toEqual(['Głośnik', 'Słuchawki']);
    expect(within(meter()).getByRole('radio', { name: 'Głośnik' })).toHaveAttribute('aria-checked', 'true');
    expect(screen.queryByTestId('live-tempo')).toBeNull();
    expect(meter()).not.toHaveTextContent(/wyłącz/i);
  });

  it('locks the choice while recording', () => {
    setup({ phase: 'recording' });
    tap('Gitara');
    tap('Nagrywaj');
    for (const radio of within(meter()).getAllByRole('radio')) expect(radio).toBeDisabled();
  });

  it('passes the headphones choice made before recording to the session and shows the reading during the take', () => {
    const { start, push } = setup({ phase: 'count-in', tempo: { status: 'listening', bpm: null } });
    tap('Gitara');
    fireEvent.click(within(meter()).getByRole('radio', { name: 'Słuchawki' }));
    tap('Nagrywaj');
    expect(start.mock.calls[0][0]).toMatchObject({ headphones: true });
    push({ phase: 'recording', tempo: { status: 'listening', bpm: 96 } });
    expect(screen.getByTestId('live-tempo')).toHaveTextContent('96 BPM');
    expect(meter()).toHaveTextContent('Ustawione: 100 BPM');
  });

  it('records on the speaker by default: the session is told no headphones', () => {
    const { start } = setup();
    tap('Gitara');
    tap('Nagrywaj');
    expect(start.mock.calls[0][0]).toMatchObject({ headphones: false });
  });

  it('shows the usual explanation when the tempo listener cannot hear, and the take goes on', () => {
    const { push } = setup({ phase: 'recording', tempo: { status: 'listening', bpm: null } });
    tap('Gitara');
    fireEvent.click(within(meter()).getByRole('radio', { name: 'Słuchawki' }));
    tap('Nagrywaj');
    push({ tempo: { status: 'other', bpm: null } });
    expect(within(meter()).getByRole('status')).toBeInTheDocument();
    expect(screen.getByTestId('timer')).toBeInTheDocument();
  });
});
