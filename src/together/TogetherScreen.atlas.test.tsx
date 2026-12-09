import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DesignProvider } from '../design-choice/index.ts';
import { PIECES } from '../graj/repertoire/index.ts';
import { TogetherScreen, type ShareAction } from './TogetherScreen.tsx';
import { decodeRoom, encodeRoom, type RoomSettings } from './roomCode.ts';
import type { TogetherSession, TogetherState, startTogether } from './session.ts';

// The atlas view of Razem: same roles, names and test ids as the poster view.
const ROOM: RoomSettings = { pieceId: PIECES[0].id, styleId: 'ska', bpm: 85, key: 3 };

function baseState(over: Partial<TogetherState> = {}): TogetherState {
  return { phase: 'waiting', startsInMs: 2300, chord: null, nextChord: null, barInPiece: null, settings: ROOM, ...over };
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
    stop: vi.fn(() => push({ phase: 'ended', startsInMs: null })),
  };
  return { session, push };
}

function setup(props: { initialCode?: string | null; share?: ShareAction; initial?: Partial<TogetherState> } = {}) {
  const fake = fakeSession(props.initial);
  const start = vi.fn<typeof startTogether>(() => fake.session);
  const onBack = vi.fn();
  render(
    <DesignProvider initialDesign="atlas">
      <TogetherScreen onBack={onBack} start={start} initialCode={props.initialCode} share={props.share} />
    </DesignProvider>,
  );
  return { ...fake, start, onBack };
}

const tap = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
const code = () => screen.getByTestId('room-code').textContent ?? '';

afterEach(cleanup);

describe('Razem, atlas look', () => {
  it('names the screen and shows the code of the settings, changing with them', () => {
    setup();
    expect(screen.getByRole('heading', { level: 1, name: 'Razem' })).toBeInTheDocument();
    const first = code();
    expect(first).toMatch(/^[0-9A-Z]{4}$/);
    fireEvent.click(screen.getByRole('radio', { name: 'Skocznie' }));
    tap('Szybciej');
    tap('Tonacja wyżej');
    expect(decodeRoom(code())).toEqual({ pieceId: PIECES[0].id, styleId: 'ska', bpm: 105, key: 1 });
    expect(screen.getByTestId('Tempo-value')).toHaveTextContent('105 BPM');
    expect(screen.getByTestId('Tonacja-value')).toHaveTextContent('Des-dur');
  });

  it('starts the session once with the room settings and goes back', () => {
    const { start, onBack } = setup();
    fireEvent.click(screen.getByRole('radio', { name: 'Skocznie' }));
    tap('Graj razem');
    expect(start).toHaveBeenCalledTimes(1);
    expect(start.mock.calls[0][0].room).toEqual({ pieceId: PIECES[0].id, styleId: 'ska', bpm: 100, key: 0 });
    cleanup();
    const second = setup();
    tap('Wróć');
    expect(second.onBack).toHaveBeenCalledTimes(1);
    expect(onBack).not.toHaveBeenCalled();
  });

  it('a typed valid code switches to read-only settings; a wrong one shows the alert', () => {
    setup();
    fireEvent.change(screen.getByLabelText('Masz kod?'), { target: { value: 'ZZZZ' } });
    tap('Dołącz');
    expect(screen.getByRole('alert')).toHaveTextContent('Ten kod nie pasuje. Sprawdź go jeszcze raz.');
    expect(screen.getByRole('radio', { name: 'Pop' })).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Masz kod?'), { target: { value: ` ${encodeRoom(ROOM).toLowerCase()} ` } });
    tap('Dołącz');
    expect(screen.getByTestId('Styl-value')).toHaveTextContent('Skocznie');
    expect(screen.getByTestId('Tempo-value')).toHaveTextContent('85 BPM');
    expect(code()).toBe(encodeRoom(ROOM));
    expect(screen.queryByRole('radio')).not.toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('a room link opens the read-only view and "Zrób własny pokój" returns to the settings', () => {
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

  it('shares the room link, or copies it and confirms', async () => {
    const run = vi.fn(() => Promise.resolve());
    setup({ share: { kind: 'share', run } });
    tap('Udostępnij');
    expect(String((run.mock.calls[0] as unknown[])[0])).toMatch(new RegExp(`#razem/${code()}$`));
    cleanup();
    setup({ share: { kind: 'copy', run } });
    expect(screen.queryByRole('button', { name: 'Udostępnij' })).not.toBeInTheDocument();
    tap('Skopiuj link');
    expect(await screen.findByText('Link skopiowany')).toBeInTheDocument();
  });

  it('shows the countdown, then the chord, next chord and bar, with no setting controls', () => {
    const { push } = setup();
    tap('Graj razem');
    expect(screen.getByTestId('waiting')).toHaveTextContent('Wchodzimy za 3 s');
    expect(screen.queryByRole('radio')).not.toBeInTheDocument();
    push({ phase: 'playing', startsInMs: null, chord: 'G7', nextChord: 'C', barInPiece: 1 });
    expect(screen.getByTestId('chord')).toHaveTextContent('G7');
    expect(screen.getByTestId('next-chord')).toHaveTextContent('C');
    expect(screen.getByTestId('bar')).toHaveTextContent('Takt 2 z 4');
    expect(screen.getByTestId('Tempo-value')).toHaveTextContent('85 BPM');
    for (const name of ['Szybciej', 'Wolniej', 'Tonacja wyżej', 'Tonacja niżej']) {
      expect(screen.queryByRole('button', { name })).not.toBeInTheDocument();
    }
  });

  it('Skończ stops the session; the ended view offers Dołącz ponownie and Wróć', () => {
    const { session, start, onBack, push } = setup();
    tap('Graj razem');
    tap('Skończ');
    expect(session.stop).toHaveBeenCalled();
    tap('Dołącz ponownie');
    expect(start).toHaveBeenCalledTimes(2);
    push({ phase: 'waiting', startsInMs: 1500 });
    tap('Skończ');
    tap('Wróć');
    expect(onBack).toHaveBeenCalledTimes(1);
  });
});
