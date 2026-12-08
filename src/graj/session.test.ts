import { describe, expect, it, vi } from 'vitest';
import {
  MicError,
  type FinishedSession,
  type Listening,
  type ListeningState,
  type PlaySession,
  type PlaySessionStore,
  type startListening,
} from '../played-minutes/index.ts';
import type { BackingEngine } from './audio/engine.ts';
import type { ChordInfo } from './music/sequencer.ts';
import { CLOSE_DELAY_MS, LISTENER_FALLBACK_MS, startGraj, type GrajSession } from './session.ts';

function finished(playedMs: number, totalMs = playedMs + 20_000): FinishedSession {
  return {
    startedAt: '2026-12-07T10:00:00.000Z',
    endedAt: '2026-12-07T10:05:00.000Z',
    day: '2026-12-07',
    playedMs,
    totalMs,
  };
}

function setup(result: FinishedSession = finished(120_000), instrument = 'Gitara') {
  const log: string[] = [];
  const contexts: { resume: ReturnType<typeof vi.fn>; close: ReturnType<typeof vi.fn> }[] = [];
  const createContext = vi.fn(() => {
    const ctx = { resume: vi.fn(() => Promise.resolve()), close: vi.fn(() => Promise.resolve()) };
    contexts.push(ctx);
    log.push('context');
    return ctx as unknown as AudioContext;
  });

  let chordCb: ((chord: ChordInfo) => void) | null = null;
  let soundingCb: (() => void) | null = null;
  let turnCb: ((turn: 'call' | 'answer' | null) => void) | null = null;
  const engine = {
    start: vi.fn(() => void log.push('engine.start')),
    stop: vi.fn(() => void log.push('engine.stop')),
    setStyle: vi.fn(),
    setTempo: vi.fn(),
    setKey: vi.fn(),
    setGame: vi.fn(),
    onTurn: vi.fn((cb: (turn: 'call' | 'answer' | null) => void) => {
      turnCb = cb;
      return () => {};
    }),
    onChord: vi.fn((cb: (chord: ChordInfo) => void) => {
      chordCb = cb;
      return () => {};
    }),
    onSounding: vi.fn((cb: () => void) => {
      soundingCb = cb;
    }),
    settings: vi.fn(() => ({ styleId: 'pop', bpm: 100, key: 0 })),
  };
  const createEngine = vi.fn(() => engine as unknown as BackingEngine);

  const subscribers = new Set<(s: ListeningState) => void>();
  let ended: FinishedSession | null = null;
  const stop = vi.fn(() => {
    log.push('listening.stop');
    ended ??= result;
    return ended;
  });
  const listening: Listening = {
    subscribe(cb) {
      subscribers.add(cb);
      return () => subscribers.delete(cb);
    },
    stop,
  };
  let resolveListening: (l: Listening) => void = () => {};
  let rejectListening: (e: unknown) => void = () => {};
  const start = vi.fn<typeof startListening>((deps) => {
    log.push('listener.start');
    void deps; // the pre-made context is passed through createContext
    return new Promise<Listening>((resolve, reject) => {
      resolveListening = resolve;
      rejectListening = reject;
    });
  });

  const saved: PlaySession[] = [];
  const store: PlaySessionStore = {
    save: vi.fn((record: PlaySession) => {
      saved.push(record);
      return Promise.resolve(record);
    }),
    weekTotals: vi.fn(() => Promise.resolve({ thisWeekMs: 0, lastWeekMs: 0 })),
  };

  const timers: { fn: () => void; ms: number; cancelled: boolean }[] = [];
  const after = vi.fn((fn: () => void, ms: number) => {
    const timer = { fn, ms, cancelled: false };
    timers.push(timer);
    return () => {
      timer.cancelled = true;
    };
  });
  let hidden: (() => void) | null = null;
  const onPageHidden = vi.fn((cb: () => void) => {
    hidden = cb;
    return () => {};
  });

  const begin = (): GrajSession =>
    startGraj({
      instrument,
      createContext,
      createEngine,
      startListening: start,
      store,
      after,
      onPageHidden,
      newId: () => 'id-1',
    });

  const flush = () => new Promise<void>((resolve) => setTimeout(resolve, 0));
  const emitLive = (state: Partial<ListeningState>) =>
    subscribers.forEach((cb) => cb({ playing: false, playedMs: 0, elapsedMs: 0, finished: null, ...state }));

  return {
    begin,
    log,
    contexts,
    createContext,
    engine,
    start,
    stop,
    listening,
    resolveListening: () => resolveListening(listening),
    rejectListening: (e: unknown) => rejectListening(e),
    store,
    saved,
    timers,
    soundingCb: () => soundingCb?.(),
    chordCb: (chord: ChordInfo) => chordCb?.(chord),
    turnCb: (turn: 'call' | 'answer' | null) => turnCb?.(turn),
    hidden: () => hidden?.(),
    flush,
    emitLive,
    ended: () => ended,
  };
}

const C_CHORD: ChordInfo = { degree: 1, quality: 'maj', name: 'C', key: 0 };
const G7_CHORD: ChordInfo = { degree: 5, quality: 'dom7', name: 'G7', key: 0 };

describe('startGraj', () => {
  it('creates and resumes both contexts and starts the backing before the first await', () => {
    const t = setup();
    t.begin();
    expect(t.createContext).toHaveBeenCalledTimes(2);
    expect(t.contexts.every((ctx) => ctx.resume.mock.calls.length === 1)).toBe(true);
    expect(t.log).toEqual(['context', 'context', 'engine.start']);
    expect(t.start).not.toHaveBeenCalled();
  });

  it('starts the listener only after the first backing sound, with the pre-made context', async () => {
    const t = setup();
    const session = t.begin();
    expect(session.state().mic).toBe('pending');
    t.soundingCb();
    expect(t.log.indexOf('engine.start')).toBeLessThan(t.log.indexOf('listener.start'));
    const deps = t.start.mock.calls[0][0];
    expect(deps?.createContext?.()).toBe(t.contexts[1]);
    t.resolveListening();
    await t.flush();
    expect(session.state().mic).toBe('listening');
  });

  it('starts the listener from the fallback timer when no sound is reported, and only once', () => {
    const t = setup();
    t.begin();
    const fallback = t.timers.find((timer) => timer.ms === LISTENER_FALLBACK_MS);
    expect(fallback).toBeDefined();
    fallback?.fn();
    t.soundingCb();
    expect(t.start).toHaveBeenCalledTimes(1);
  });

  it('leaves the backing playing when the microphone is refused', async () => {
    const t = setup();
    const session = t.begin();
    t.soundingCb();
    t.rejectListening(new MicError('denied'));
    await t.flush();
    expect(session.state().mic).toBe('denied');
    expect(session.state().phase).toBe('playing');
    expect(t.engine.stop).not.toHaveBeenCalled();
  });

  it.each([
    [new MicError('unavailable'), 'unavailable'],
    [new MicError('other'), 'failed'],
    [new Error('boom'), 'failed'],
  ])('maps a listener error to the %# mic status', async (error, status) => {
    const t = setup();
    const session = t.begin();
    t.soundingCb();
    t.rejectListening(error);
    await t.flush();
    expect(session.state().mic).toBe(status);
  });

  it('follows the chord and the live listening state', async () => {
    const t = setup();
    const session = t.begin();
    t.chordCb(C_CHORD);
    expect(session.state().chord).toBe('C');
    t.soundingCb();
    t.resolveListening();
    await t.flush();
    t.emitLive({ playing: true, playedMs: 3200, elapsedMs: 5100 });
    expect(session.state()).toMatchObject({ heard: true, playedMs: 3200, elapsedMs: 5100 });
  });

  it('has no hint before the first chord and one after it', () => {
    const t = setup(undefined, 'Pianino');
    const session = t.begin();
    expect(session.state().hint).toBeNull();
    t.chordCb(C_CHORD);
    expect(session.state().hint).toMatchObject({ kind: 'pitched', tones: ['C', 'E', 'G'] });
  });

  it('follows a chord change', () => {
    const t = setup(undefined, 'Pianino');
    const session = t.begin();
    t.chordCb(C_CHORD);
    t.chordCb(G7_CHORD);
    expect(session.state().hint).toMatchObject({ tones: ['G', 'H', 'D', 'F'] });
  });

  it('follows a key change', () => {
    const t = setup(undefined, 'Pianino');
    const session = t.begin();
    t.chordCb(C_CHORD);
    t.chordCb({ degree: 1, quality: 'maj', name: 'Des', key: 1 });
    expect(session.state().hint).toMatchObject({ tones: ['Des', 'F', 'As'], writtenKey: 'Des-dur' });
  });

  it('writes the hint for the instrument of the session', () => {
    const trumpet = setup(undefined, 'Trąbka');
    const trumpetSession = trumpet.begin();
    trumpet.chordCb(C_CHORD);
    expect(trumpetSession.state().hint).toMatchObject({ tones: ['D', 'Fis', 'A'], writtenKey: 'D-dur', transposed: true });

    const drums = setup(undefined, 'Perkusja');
    const drumSession = drums.begin();
    drums.chordCb(C_CHORD);
    expect(drumSession.state().hint).toEqual({ kind: 'unpitched' });
  });

  it('forwards the live setters to the engine and reports the settings', () => {
    const t = setup();
    const session = t.begin();
    session.setStyle('ska');
    session.setTempo(103);
    session.setKey(40);
    expect(t.engine.setStyle).toHaveBeenCalledWith('ska');
    expect(t.engine.setTempo).toHaveBeenCalledWith(105);
    expect(t.engine.setKey).toHaveBeenCalledWith(11);
    expect(session.state().settings).toEqual({ styleId: 'pop', bpm: 100, key: 0 });
  });
});

describe('answer game', () => {
  it('starts off and follows setGame and the reported turns', () => {
    const t = setup();
    const session = t.begin();
    expect(session.state().game).toEqual({ on: false, turn: null });
    session.setGame(true);
    expect(t.engine.setGame).toHaveBeenCalledWith(true);
    expect(session.state().game).toEqual({ on: true, turn: null });
    t.turnCb('call');
    expect(session.state().game).toEqual({ on: true, turn: 'call' });
    t.turnCb('answer');
    expect(session.state().game).toEqual({ on: true, turn: 'answer' });
    session.setGame(false);
    expect(t.engine.setGame).toHaveBeenLastCalledWith(false);
    t.turnCb('call');
    expect(session.state().game).toEqual({ on: false, turn: null });
  });

  it('saves the same record with the game on as without it, and ignores setGame after the end', async () => {
    const plain = setup();
    const plainSession = plain.begin();
    plain.soundingCb();
    plain.resolveListening();
    await plain.flush();
    plainSession.stop();
    await plain.flush();

    const t = setup();
    const session = t.begin();
    t.soundingCb();
    t.resolveListening();
    await t.flush();
    session.setGame(true);
    t.turnCb('call');
    session.stop();
    await t.flush();
    expect(t.saved).toEqual(plain.saved);
    session.setGame(false);
    expect(t.engine.setGame).toHaveBeenCalledTimes(1);
    expect(session.state().game.on).toBe(true);
  });
});

describe('ending', () => {
  async function playing() {
    const t = setup();
    const session = t.begin();
    t.soundingCb();
    t.resolveListening();
    await t.flush();
    return { t, session };
  }

  it('stop ends the engine and the listener once and saves once with the backing flag and instrument', async () => {
    const { t, session } = await playing();
    session.stop();
    session.stop();
    await t.flush();
    expect(t.engine.stop).toHaveBeenCalledTimes(1);
    expect(t.stop).toHaveBeenCalledTimes(1);
    expect(t.saved).toHaveLength(1);
    expect(t.saved[0]).toMatchObject({ id: 'id-1', withBacking: true, instrument: 'Gitara', playedMs: 120_000 });
    expect(session.state()).toMatchObject({ phase: 'ended', result: 'saved', playedMs: 120_000 });
  });

  it('closes the backing context shortly after stopping, not at once', async () => {
    const { t, session } = await playing();
    session.stop();
    expect(t.contexts[0].close).not.toHaveBeenCalled();
    t.timers.find((timer) => timer.ms === CLOSE_DELAY_MS)?.fn();
    expect(t.contexts[0].close).toHaveBeenCalledTimes(1);
  });

  it('saves nothing when no playing was heard', async () => {
    const t = setup(finished(0));
    const session = t.begin();
    t.soundingCb();
    t.resolveListening();
    await t.flush();
    session.stop();
    await t.flush();
    expect(t.saved).toHaveLength(0);
    expect(session.state()).toMatchObject({ phase: 'ended', result: 'no-playing' });
  });

  it('saves nothing and never starts the listener when stopped before the microphone opened', async () => {
    const t = setup();
    const session = t.begin();
    session.stop();
    t.soundingCb();
    await t.flush();
    expect(t.start).not.toHaveBeenCalled();
    expect(t.contexts[1].close).toHaveBeenCalledTimes(1);
    expect(session.state().result).toBe('no-playing');
  });

  it('stops a listener that finished opening after the session ended', async () => {
    const t = setup();
    const session = t.begin();
    t.soundingCb();
    session.stop();
    t.resolveListening();
    await t.flush();
    expect(t.stop).toHaveBeenCalledTimes(1);
    expect(t.saved).toHaveLength(0);
  });

  it('ends both when the page is hidden', async () => {
    const { t, session } = await playing();
    t.hidden();
    await t.flush();
    expect(t.engine.stop).toHaveBeenCalledTimes(1);
    expect(t.stop).toHaveBeenCalledTimes(1);
    expect(t.saved).toHaveLength(1);
    expect(session.state().phase).toBe('ended');
  });

  it('ends both once when the listener reports it finished', async () => {
    const { t, session } = await playing();
    t.emitLive({ finished: finished(60_000) });
    await t.flush();
    expect(t.engine.stop).toHaveBeenCalledTimes(1);
    expect(t.saved).toHaveLength(1);
    expect(t.saved[0].playedMs).toBe(120_000); // the listener's own stop() result wins
    session.stop();
    expect(t.saved).toHaveLength(1);
  });

  it('reports a failed save and saves again on retry', async () => {
    const { t, session } = await playing();
    vi.mocked(t.store.save).mockRejectedValueOnce(new Error('disk'));
    session.stop();
    await t.flush();
    expect(session.state().result).toBe('save-failed');
    expect(session.state().failedRecord?.id).toBe('id-1');
    session.retrySave();
    await t.flush();
    expect(session.state().result).toBe('saved');
    expect(t.saved).toHaveLength(1);
  });
});
