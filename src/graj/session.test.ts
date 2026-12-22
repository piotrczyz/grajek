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
import { buildSnapshot, createNoteCollector, type Snapshot } from '../snapshot/index.ts';
import type { ChordInfo } from './music/sequencer.ts';
import { listenForTempo } from '../tempo/index.ts';
import {
  CLOSE_DELAY_MS,
  LISTENER_FALLBACK_MS,
  RELEARN_DELAY_MS,
  startGraj,
  type GrajSession,
} from './session.ts';

vi.mock('../snapshot/index.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../snapshot/index.ts')>();
  return {
    ...actual,
    buildSnapshot: vi.fn(actual.buildSnapshot),
    createNoteCollector: vi.fn(actual.createNoteCollector),
  };
});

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
    setMuted: vi.fn(),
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
    relearnRoom: vi.fn(),
    subscribe(cb) {
      subscribers.add(cb);
      return () => subscribers.delete(cb);
    },
    stop,
  };
  let resolveListening: (l: Listening) => void = () => {};
  let rejectListening: (e: unknown) => void = () => {};
  let onMic: ((source: AudioNode) => void) | undefined;
  const start = vi.fn<typeof startListening>((deps) => {
    log.push('listener.start');
    onMic = deps?.onMic; // the pre-made context is passed through createContext
    return new Promise<Listening>((resolve, reject) => {
      resolveListening = resolve;
      rejectListening = reject;
    });
  });

  const mic = { id: 'mic-source' } as unknown as AudioNode;
  const tempoListeners: {
    args: Parameters<typeof listenForTempo>[0];
    setReference: ReturnType<typeof vi.fn>;
    stop: ReturnType<typeof vi.fn>;
  }[] = [];
  const tempoStart = vi.fn<typeof listenForTempo>((args) => {
    log.push('tempo.start');
    const listener = {
      args,
      setReference: vi.fn(),
      stop: vi.fn(() => void log.push('tempo.stop')),
    };
    tempoListeners.push(listener);
    return listener;
  });

  const saved: PlaySession[] = [];
  const store: PlaySessionStore = {
    save: vi.fn((record: PlaySession) => {
      saved.push(record);
      return Promise.resolve(record);
    }),
    weekTotals: vi.fn(() => Promise.resolve({ thisWeekMs: 0, lastWeekMs: 0 })),
    previousSnapshotSession: vi.fn(() => Promise.resolve<PlaySession | null>(null)),
    weekSessions: vi.fn(() => Promise.resolve<PlaySession[]>([])),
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

  const clock = { ms: 1_000_000 };
  const begin = (given = instrument): GrajSession =>
    startGraj({
      instrument: given,
      now: () => clock.ms,
      createContext,
      createEngine,
      startListening: start,
      listenForTempo: tempoStart,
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
    mic,
    openMic: () => onMic?.(mic),
    tempoListeners,
    tempoStart,
    clock,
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

const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

describe('the snapshot at the end', () => {
  async function playing(
    instrument = 'Gitara',
    result?: FinishedSession,
    prepare?: (t: ReturnType<typeof setup>) => void,
  ) {
    const t = setup(result);
    prepare?.(t);
    const session = t.begin(instrument);
    t.soundingCb();
    t.resolveListening();
    await t.flush();
    const onFrame = t.start.mock.calls[0][0]?.onFrame;
    if (!onFrame) throw new Error('the session must pass onFrame to the listener');
    return { t, session, onFrame };
  }

  /** Feeds melodic phrases: `notes` of 700 ms each, then 600 ms of silence. */
  function feedPhrases(onFrame: (frame: { timeMs: number; hz: number | null; clarity: number; levelDb: number }, heard: boolean) => void, phrases: number[][]) {
    let timeMs = 0;
    for (const notes of phrases) {
      for (const midi of notes) {
        for (let i = 0; i < 35; i += 1, timeMs += 20) onFrame({ timeMs, hz: hz(midi), clarity: 0.95, levelDb: -20 }, true);
      }
      for (let i = 0; i < 30; i += 1, timeMs += 20) onFrame({ timeMs, hz: null, clarity: 0, levelDb: -80 }, false);
    }
  }

  const SCALE_PHRASE = [60, 62, 64, 65, 67, 69, 71, 72];

  it('saves the snapshot with the session and shows it in the state', async () => {
    const { t, session } = await playing();
    session.stop();
    await t.flush();
    expect(t.store.previousSnapshotSession).toHaveBeenCalledWith('Gitara', '1970-01-01T00:16:40.000Z');
    expect(t.saved).toHaveLength(1);
    const snapshot = t.saved[0].snapshot as Snapshot;
    expect(snapshot).toMatchObject({
      v: 1,
      tempo: { mainBpm: 100, minBpm: 100, maxBpm: 100 },
      notes: { status: 'minutes-only' },
      change: null,
    });
    expect(session.state().snapshot).toEqual(snapshot);
    expect(session.state()).toMatchObject({ result: 'saved', playedMs: 120_000 });
  });

  it('describes the notes of a one-note instrument from the frames the listener hands over', async () => {
    const { t, session, onFrame } = await playing('Flet', finished(30_000));
    feedPhrases(onFrame, [SCALE_PHRASE, SCALE_PHRASE, SCALE_PHRASE]);
    session.stop();
    await t.flush();
    const notes = t.saved[0].snapshot?.notes;
    expect(notes?.status).toBe('described');
    if (notes?.status !== 'described') return;
    expect(notes.noteCount).toBe(24);
    expect(notes.lowMidi).toBe(60);
    expect(notes.highMidi).toBe(72);
  });

  it('says the notes were not recognised when the frames are too few', async () => {
    const { t, session, onFrame } = await playing('Flet', finished(30_000));
    feedPhrases(onFrame, [[69]]);
    session.stop();
    await t.flush();
    expect(t.saved[0].snapshot?.notes).toEqual({ status: 'uncertain', reason: 'too-few-notes' });
    expect(t.saved[0].snapshot?.suggestion).toEqual({ id: 'closer-to-phone' });
  });

  it('uses the time spent at each tempo', async () => {
    const { t, session } = await playing();
    let bpm = 100;
    t.engine.setTempo.mockImplementation((value: number) => {
      bpm = value;
    });
    t.engine.settings.mockImplementation(() => ({ styleId: 'pop', bpm, key: 0 }));
    t.clock.ms += 10_000;
    session.setTempo(120); // 100 BPM for 10 s
    t.clock.ms += 60_000;
    session.stop(); // 120 BPM for 60 s
    await t.flush();
    expect(t.saved[0].snapshot?.tempo).toEqual({ mainBpm: 120, minBpm: 100, maxBpm: 120 });
  });

  it('compares with the previous snapshot of the same instrument', async () => {
    const previous: PlaySession = {
      ...finished(60_000),
      id: 'old',
      startedAt: '2026-12-01T10:00:00.000Z',
      instrument: 'Gitara',
      snapshot: {
        v: 1,
        tempo: { mainBpm: 90, minBpm: 90, maxBpm: 90 },
        notes: { status: 'minutes-only' },
        change: null,
        suggestion: { id: 'other-style' },
      },
    };
    const { t, session } = await playing('Gitara', undefined, (x) =>
      vi.mocked(x.store.previousSnapshotSession).mockResolvedValueOnce(previous),
    );
    session.stop();
    await t.flush();
    expect(t.saved[0].snapshot?.change).toMatchObject({
      sinceStartedAt: '2026-12-01T10:00:00.000Z',
      playedMsDelta: 60_000,
      tempoDeltaBpm: 10,
    });
  });

  it('saves with the snapshot, without the comparison, when the previous-session lookup fails', async () => {
    const { t, session } = await playing('Gitara', undefined, (x) =>
      vi.mocked(x.store.previousSnapshotSession).mockRejectedValueOnce(new Error('disk')),
    );
    session.stop();
    await t.flush();
    expect(t.saved).toHaveLength(1);
    expect(t.saved[0].snapshot).toBeDefined();
    expect(t.saved[0].snapshot?.change).toBeNull();
    expect(session.state().result).toBe('saved');
  });

  it('saves at once, without the comparison, when the previous-session lookup never settles', async () => {
    const { t, session } = await playing('Gitara', undefined, (x) =>
      vi.mocked(x.store.previousSnapshotSession).mockReturnValueOnce(new Promise(() => {})),
    );
    session.stop();
    expect(t.store.save).toHaveBeenCalledTimes(1); // the same tick: nothing awaited before the save
    await t.flush();
    expect(t.saved).toHaveLength(1);
    expect(t.saved[0].snapshot?.change).toBeNull();
    expect(session.state().result).toBe('saved');
  });

  it('keeps the listener running when the note collector throws, and saves without the notes', async () => {
    const push = vi.fn(() => {
      throw new Error('segment');
    });
    const { t, session, onFrame } = await playing('Gitara', undefined, () =>
      vi.mocked(createNoteCollector).mockReturnValueOnce({ push, finish: () => null } as unknown as ReturnType<typeof createNoteCollector>),
    );
    const frame = { timeMs: 0, hz: 440, clarity: 0.95, levelDb: -20 };
    expect(() => onFrame(frame, true)).not.toThrow();
    expect(() => onFrame({ ...frame, timeMs: 20 }, true)).not.toThrow();
    expect(push).toHaveBeenCalledTimes(1); // not fed again after the first throw
    session.stop();
    await t.flush();
    expect(t.saved).toHaveLength(1);
    expect(t.saved[0].snapshot?.notes.status).not.toBe('described');
  });

  it('still saves the minutes, without a snapshot, when building it throws', async () => {
    const { t, session } = await playing();
    vi.mocked(buildSnapshot).mockImplementationOnce(() => {
      throw new Error('boom');
    });
    session.stop();
    await t.flush();
    expect(t.saved).toHaveLength(1);
    expect(t.saved[0]).not.toHaveProperty('snapshot');
    expect(t.saved[0].playedMs).toBe(120_000);
    expect(session.state()).toMatchObject({ result: 'saved', snapshot: null });
  });

  it('keeps the snapshot on a failed save and retries with the same record', async () => {
    const { t, session } = await playing();
    vi.mocked(t.store.save).mockRejectedValueOnce(new Error('disk'));
    session.stop();
    await t.flush();
    const state = session.state();
    expect(state.result).toBe('save-failed');
    expect(state.snapshot).not.toBeNull();
    expect(state.failedRecord?.snapshot).toEqual(state.snapshot);
    const failed = state.failedRecord;
    session.retrySave();
    await t.flush();
    expect(t.saved).toEqual([failed]);
    expect(session.state()).toMatchObject({ result: 'saved' });
    expect(session.state().snapshot).toEqual(failed?.snapshot);
    expect(t.store.previousSnapshotSession).toHaveBeenCalledTimes(1);
  });

  it('makes no snapshot when nothing was played', async () => {
    const { t, session } = await playing('Gitara', finished(0));
    session.stop();
    await t.flush();
    expect(t.saved).toHaveLength(0);
    expect(session.state()).toMatchObject({ result: 'no-playing', snapshot: null });
  });
});

describe('where the backing sounds', () => {
  /** A running session whose microphone is open. */
  async function playing(result?: FinishedSession) {
    const t = setup(result);
    const session = t.begin();
    t.soundingCb();
    t.resolveListening();
    t.openMic();
    await t.flush();
    return { t, session };
  }
  const relearnTimer = (t: ReturnType<typeof setup>) => t.timers.filter((timer) => timer.ms === RELEARN_DELAY_MS);

  it('starts on the speaker, with the backing sounding and no tempo listener', async () => {
    const { t, session } = await playing();
    expect(session.state().output).toBe('speaker');
    expect(t.tempoStart).not.toHaveBeenCalled();
    expect(t.engine.setMuted).not.toHaveBeenCalled();
  });

  it('listens for the tempo only with the microphone open and the backing off the speaker', async () => {
    const t = setup();
    const session = t.begin();
    t.soundingCb();
    session.setOutput('headphones');
    // The microphone is not open yet: nothing to listen to.
    expect(t.tempoStart).not.toHaveBeenCalled();
    t.resolveListening();
    t.openMic();
    await t.flush();
    expect(t.tempoStart).toHaveBeenCalledTimes(1);
    expect(t.tempoListeners[0].args).toMatchObject({ source: t.mic, referenceBpm: 100 });
    expect(session.state().tempo).toEqual({ status: 'listening', bpm: null });
  });

  it('never listens for the tempo while the backing is on the speaker', async () => {
    const { t, session } = await playing();
    t.emitLive({ playing: true });
    session.setTempo(110);
    expect(t.tempoStart).not.toHaveBeenCalled();
  });

  it('shows the readings and follows the tempo that was set', async () => {
    const { t, session } = await playing();
    session.setOutput('headphones');
    const { args, setReference } = t.tempoListeners[0];
    args.onTempo(92);
    expect(session.state().tempo).toEqual({ status: 'listening', bpm: 92 });
    args.onTempo(null);
    expect(session.state().tempo).toEqual({ status: 'listening', bpm: null });
    t.engine.settings.mockReturnValue({ styleId: 'pop', bpm: 110, key: 0 });
    session.setTempo(110);
    expect(setReference).toHaveBeenCalledWith(110);
  });

  it('stops the tempo listener when the backing returns to the speaker, and listens again later', async () => {
    const { t, session } = await playing();
    session.setOutput('headphones');
    session.setOutput('speaker');
    expect(t.tempoListeners[0].stop).toHaveBeenCalledTimes(1);
    session.setOutput('off');
    expect(t.tempoStart).toHaveBeenCalledTimes(2);
  });

  it('stops the tempo listener when the session ends, once', async () => {
    const { t, session } = await playing();
    session.setOutput('headphones');
    session.stop();
    expect(t.tempoListeners[0].stop).toHaveBeenCalledTimes(1);
    expect(t.log.indexOf('tempo.stop')).toBeLessThan(t.log.indexOf('engine.stop'));
  });

  it('does not start the tempo listener for a microphone that opens after the end', async () => {
    const t = setup();
    const session = t.begin();
    t.soundingCb();
    session.setOutput('headphones');
    session.stop();
    t.openMic();
    expect(t.tempoStart).not.toHaveBeenCalled();
  });

  it('shows the microphone error in the tempo status and keeps the backing playing', async () => {
    const t = setup();
    const session = t.begin();
    t.soundingCb();
    session.setOutput('headphones');
    t.rejectListening(new MicError('denied'));
    await t.flush();
    expect(session.state().tempo).toEqual({ status: 'denied', bpm: null });
    expect(session.state().phase).toBe('playing');
  });

  it('shows a tempo listener that failed as an error, without ending the session', async () => {
    const { t, session } = await playing();
    session.setOutput('headphones');
    t.tempoListeners[0].args.onFailed();
    expect(session.state().tempo).toEqual({ status: 'other', bpm: null });
    expect(session.state().phase).toBe('playing');
  });

  it('mutes the backing for "off" and brings it back on the speaker', async () => {
    const { t, session } = await playing();
    session.setOutput('off');
    expect(t.engine.setMuted).toHaveBeenLastCalledWith(true);
    session.setOutput('headphones');
    expect(t.engine.setMuted).toHaveBeenLastCalledWith(false);
    session.setOutput('off');
    session.setOutput('speaker');
    expect(t.engine.setMuted).toHaveBeenLastCalledWith(false);
  });

  it('learns the room again after the delay when the backing returns to the speaker', async () => {
    const { t, session } = await playing();
    session.setOutput('off');
    session.setOutput('speaker');
    expect(t.listening.relearnRoom).not.toHaveBeenCalled();
    relearnTimer(t).forEach((timer) => timer.fn());
    expect(t.listening.relearnRoom).toHaveBeenCalledTimes(1);
  });

  it('does not learn the room when the session ended or the backing left the speaker again', async () => {
    const { t, session } = await playing();
    session.setOutput('off');
    session.setOutput('speaker');
    session.setOutput('off');
    relearnTimer(t).forEach((timer) => timer.fn());
    expect(t.listening.relearnRoom).not.toHaveBeenCalled();

    session.setOutput('speaker');
    session.stop();
    relearnTimer(t).forEach((timer) => timer.fn());
    expect(t.listening.relearnRoom).not.toHaveBeenCalled();
  });

  it('does not touch the room when the backing goes to headphones', async () => {
    const { t, session } = await playing();
    session.setOutput('headphones');
    expect(relearnTimer(t)).toHaveLength(0);
  });

  it('ends the answer game with "off" and does not turn it on while off', async () => {
    const { t, session } = await playing();
    session.setGame(true);
    expect(session.state().game.on).toBe(true);
    session.setOutput('off');
    expect(session.state().game.on).toBe(false);
    expect(t.engine.setGame).toHaveBeenLastCalledWith(false);
    t.engine.setGame.mockClear();
    session.setGame(true);
    expect(session.state().game.on).toBe(false);
    expect(t.engine.setGame).not.toHaveBeenCalled();
    session.setOutput('headphones');
    session.setGame(true);
    expect(session.state().game.on).toBe(true);
  });

  it('ignores a choice after the end', async () => {
    const { t, session } = await playing();
    session.stop();
    session.setOutput('off');
    expect(session.state().output).toBe('speaker');
    expect(t.engine.setMuted).not.toHaveBeenCalled();
  });

  it('saves the same minutes and record with the tempo listener running as without it', async () => {
    const without = await playing(finished(120_000));
    without.t.emitLive({ playing: true, playedMs: 120_000 });
    without.session.stop();
    await without.t.flush();

    const withTempo = await playing(finished(120_000));
    withTempo.session.setOutput('headphones');
    withTempo.t.tempoListeners[0].args.onTempo(95);
    withTempo.t.emitLive({ playing: true, playedMs: 120_000 });
    withTempo.session.stop();
    await withTempo.t.flush();

    expect(withTempo.t.saved).toEqual(without.t.saved);
    expect(withTempo.t.saved).toHaveLength(1);
    expect(withTempo.session.state().result).toBe(without.session.state().result);
  });
});
