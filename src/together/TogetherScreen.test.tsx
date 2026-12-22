import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PIECES } from '../graj/repertoire/index.ts';
import { NO_TEMPO, type BackingOutput } from '../tempo/index.ts';
import { TogetherScreen, type ShareAction } from './TogetherScreen.tsx';
import { decodeRoom, encodeRoom, type RoomSettings } from './roomCode.ts';
import type { TogetherSession, TogetherState, startTogether } from './session.ts';

const ROOM: RoomSettings = { pieceId: PIECES[0].id, styleId: 'ska', bpm: 85, key: 3 };

function baseState(over: Partial<TogetherState> = {}): TogetherState {
  return {
    phase: 'waiting',
    startsInMs: 2300,
    chord: null,
    nextChord: null,
    barInPiece: null,
    settings: ROOM,
    output: 'speaker',
    tempo: NO_TEMPO,
    ...over,
  };
}

function fakeSession(initial: Partial<TogetherState> = {}) {
  let state = baseState(initial);
  const subscribers = new Set<(s: TogetherState) => void>();
  const push = (over: Partial<TogetherState>) => {
    state = { ...state, ...over };
    act(() => subscribers.forEach((cb) => cb(state)));
  };
  const session: TogetherSession = {
    state: () => state,
    subscribe(cb) {
      subscribers.add(cb);
      cb(state);
      return () => subscribers.delete(cb);
    },
    setOutput: vi.fn((output: BackingOutput) => push({ output })),
    stop: vi.fn(() => push({ phase: 'ended', startsInMs: null })),
  };
  return { session, push };
}

function setup(props: { initialCode?: string | null; share?: ShareAction; initial?: Partial<TogetherState> } = {}) {
  const fake = fakeSession(props.initial);
  const start = vi.fn<typeof startTogether>(() => fake.session);
  const onBack = vi.fn();
  render(<TogetherScreen onBack={onBack} start={start} initialCode={props.initialCode} share={props.share} />);
  return { ...fake, start, onBack };
}

const tap = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
const code = () => screen.getByTestId('room-code').textContent ?? '';

afterEach(cleanup);

describe('create view', () => {
  it('shows the code of the default settings and changes it with them', () => {
    setup();
    const first = code();
    expect(first).toMatch(/^[0-9A-Z]{4}$/);
    expect(decodeRoom(first)).toMatchObject({ styleId: 'pop', bpm: 100, key: 0 });

    fireEvent.click(screen.getByRole('radio', { name: 'Skocznie' }));
    tap('Szybciej');
    tap('Tonacja wyżej');
    expect(decodeRoom(code())).toEqual({ pieceId: PIECES[0].id, styleId: 'ska', bpm: 105, key: 1 });
    expect(code()).not.toBe(first);
    expect(screen.getByTestId('Tempo-value')).toHaveTextContent('105 BPM');
    expect(screen.getByTestId('Tonacja-value')).toHaveTextContent('Des-dur');
  });

  it('stops stepping at the ends of the ranges', () => {
    setup();
    for (let i = 0; i < 20; i += 1) {
      if (!(screen.getByRole('button', { name: 'Wolniej' }) as HTMLButtonElement).disabled) tap('Wolniej');
    }
    expect(screen.getByRole('button', { name: 'Wolniej' })).toBeDisabled();
    expect(decodeRoom(code())?.bpm).toBe(60);
    expect(screen.getByRole('button', { name: 'Tonacja niżej' })).toBeDisabled();
  });

  it('starts the session once with the room settings', () => {
    const { start } = setup();
    fireEvent.click(screen.getByRole('radio', { name: 'Skocznie' }));
    tap('Graj razem');
    expect(start).toHaveBeenCalledTimes(1);
    expect(start.mock.calls[0][0].room).toEqual({ pieceId: PIECES[0].id, styleId: 'ska', bpm: 100, key: 0 });
  });

  it('goes back', () => {
    const { onBack } = setup();
    tap('Wróć');
    expect(onBack).toHaveBeenCalledTimes(1);
  });
});

describe('joining', () => {
  it('a typed valid code switches to read-only settings equal to the encoded ones', () => {
    const { start } = setup();
    fireEvent.change(screen.getByLabelText('Masz kod?'), { target: { value: ` ${encodeRoom(ROOM).toLowerCase()} ` } });
    tap('Dołącz');
    expect(screen.getByTestId('Styl-value')).toHaveTextContent('Skocznie');
    expect(screen.getByTestId('Tempo-value')).toHaveTextContent('85 BPM');
    expect(screen.getByTestId('Tonacja-value')).toHaveTextContent('Es-dur');
    expect(code()).toBe(encodeRoom(ROOM));
    expect(screen.queryByRole('radio')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Szybciej' })).not.toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    tap('Graj razem');
    expect(start.mock.calls[0][0].room).toEqual(ROOM);
  });

  it('an invalid typed code shows the message and stays on the create view', () => {
    setup();
    fireEvent.change(screen.getByLabelText('Masz kod?'), { target: { value: 'ZZZZ' } });
    tap('Dołącz');
    expect(screen.getByRole('alert')).toHaveTextContent('Ten kod nie pasuje. Sprawdź go jeszcze raz.');
    expect(screen.getByRole('radio', { name: 'Pop' })).toBeInTheDocument();
  });

  it('a valid code from the link opens the read-only view straight away', () => {
    setup({ initialCode: encodeRoom(ROOM) });
    expect(screen.getByTestId('Tempo-value')).toHaveTextContent('85 BPM');
    expect(screen.queryByRole('radio')).not.toBeInTheDocument();
    tap('Zrób własny pokój');
    expect(screen.getByRole('radio', { name: 'Pop' })).toBeInTheDocument();
  });

  it('an invalid code from the link shows the message on the create view', () => {
    setup({ initialCode: 'NOPE' });
    expect(screen.getByRole('alert')).toHaveTextContent('Ten kod nie pasuje');
    expect(screen.getByRole('radio', { name: 'Pop' })).toBeInTheDocument();
  });
});

describe('sharing', () => {
  it('offers Udostępnij when the browser can share and passes the room link', async () => {
    const run = vi.fn(() => Promise.resolve());
    setup({ share: { kind: 'share', run } });
    tap('Udostępnij');
    expect(run).toHaveBeenCalledTimes(1);
    expect(String((run.mock.calls[0] as unknown[])[0])).toMatch(new RegExp(`#razem/${code()}$`));
  });

  it('offers Skopiuj link otherwise and confirms the copy', async () => {
    const run = vi.fn(() => Promise.resolve());
    setup({ share: { kind: 'copy', run } });
    expect(screen.queryByRole('button', { name: 'Udostępnij' })).not.toBeInTheDocument();
    tap('Skopiuj link');
    expect(await screen.findByText('Link skopiowany')).toBeInTheDocument();
  });
});

describe('session views', () => {
  const begin = (initial: Partial<TogetherState> = {}) => {
    const ctx = setup({ initial });
    tap('Graj razem');
    return ctx;
  };

  it('shows the countdown while waiting', () => {
    const { push } = begin();
    expect(screen.getByTestId('waiting')).toHaveTextContent('Wchodzimy za 3 s');
    push({ startsInMs: 900 });
    expect(screen.getByTestId('waiting')).toHaveTextContent('Wchodzimy za 1 s');
    // The only choice offered is where the backing sounds, not the room's settings.
    expect(screen.getAllByRole('radio').map((radio) => radio.textContent)).toEqual(['Głośnik', 'Słuchawki', 'Bez podkładu']);
  });

  it('shows the chord, the next chord and the bar while playing', () => {
    const { push } = begin();
    push({ phase: 'playing', startsInMs: null, chord: 'G7', nextChord: 'C', barInPiece: 1 });
    expect(screen.getByTestId('chord')).toHaveTextContent('G7');
    expect(screen.getByTestId('next-chord')).toHaveTextContent('C');
    expect(screen.getByText('Następny akord')).toBeInTheDocument();
    expect(screen.getByTestId('bar')).toHaveTextContent('Takt 2 z 4');
    push({ chord: 'C', nextChord: 'G7', barInPiece: 3 });
    expect(screen.getByTestId('bar')).toHaveTextContent('Takt 4 z 4');
  });

  it('offers no control that changes style, tempo or key while waiting or playing', () => {
    const { push } = begin();
    const noSettingControls = () => {
      // The only radios are the output choice; no style radio.
      expect(screen.getAllByRole('radio').map((radio) => radio.textContent)).toEqual(['Głośnik', 'Słuchawki', 'Bez podkładu']);
      expect(screen.queryByRole('radio', { name: 'Ska' })).not.toBeInTheDocument();
      for (const name of ['Szybciej', 'Wolniej', 'Tonacja wyżej', 'Tonacja niżej']) {
        expect(screen.queryByRole('button', { name })).not.toBeInTheDocument();
      }
    };
    noSettingControls();
    push({ phase: 'playing', startsInMs: null, chord: 'C', nextChord: 'G7', barInPiece: 0 });
    noSettingControls();
    expect(screen.getByTestId('Tempo-value')).toHaveTextContent('85 BPM');
  });

  it('shows the tempo component for the room tempo with a note for the group', () => {
    const { push } = begin();
    push({ phase: 'playing', startsInMs: null, chord: 'C', nextChord: 'G7', barInPiece: 0 });
    expect(screen.getByRole('region', { name: 'Twoje tempo' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Głośnik' })).toHaveAttribute('aria-checked', 'true');
    expect(screen.queryByTestId('live-tempo')).not.toBeInTheDocument(); // the speaker drowns the player out
    push({ output: 'headphones', tempo: { status: 'listening', bpm: 82 } });
    expect(screen.getByTestId('live-tempo')).toHaveTextContent('82 BPM');
    expect(screen.getByText('Ustawione: 85 BPM')).toBeInTheDocument();
    expect(screen.getByText(/wszyscy wybierzcie to samo/)).toBeInTheDocument();
  });

  it('choosing where the backing sounds calls the session, also while waiting', () => {
    const { session } = begin();
    fireEvent.click(screen.getByRole('radio', { name: 'Słuchawki' }));
    expect(session.setOutput).toHaveBeenLastCalledWith('headphones');
    fireEvent.click(screen.getByRole('radio', { name: 'Bez podkładu' }));
    expect(session.setOutput).toHaveBeenLastCalledWith('off');
    fireEvent.click(screen.getByRole('radio', { name: 'Głośnik' }));
    expect(session.setOutput).toHaveBeenLastCalledWith('speaker');
  });

  it('a refused microphone shows the usual explanation and the chords keep showing', () => {
    const { push } = begin();
    push({ phase: 'playing', startsInMs: null, chord: 'C', nextChord: 'G7', barInPiece: 0 });
    push({ output: 'headphones', tempo: { status: 'denied', bpm: null } });
    expect(screen.getByRole('status')).toHaveTextContent(/mikrofon/i);
    expect(screen.getByTestId('chord')).toHaveTextContent('C');
  });

  it('Skończ stops the session and the ended view offers Dołącz ponownie and Wróć', () => {
    const { session, start, onBack, push } = begin();
    tap('Skończ');
    expect(session.stop).toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Dołącz ponownie' })).toBeInTheDocument();
    tap('Dołącz ponownie');
    expect(start).toHaveBeenCalledTimes(2);
    expect(start.mock.calls[1][0].room).toEqual(start.mock.calls[0][0].room);
    push({ phase: 'waiting', startsInMs: 1500 }); // the new session's first state
    tap('Skończ');
    tap('Wróć');
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it('unmounting stops a running session', () => {
    const { session } = begin();
    cleanup();
    expect(session.stop).toHaveBeenCalled();
  });

  it('shows no points, rankings or timing judgement', () => {
    const { push } = begin();
    push({ phase: 'playing', startsInMs: null, chord: 'C', nextChord: 'G7', barInPiece: 0 });
    expect(document.body.textContent).not.toMatch(/punkt|ranking|wynik|opóźni/i);
  });
});
