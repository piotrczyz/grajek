import { afterEach, describe, expect, it, vi } from 'vitest';
import { createBackingEngine, type BackingEngine, type EngineOptions } from '../graj/audio/engine.ts';
import { createFakeBackingContext, type FakeBackingContext } from '../graj/audio/fakeContext.ts';
import type { BackingContext } from '../graj/audio/voices.ts';
import { DEFAULT_PIECE } from '../graj/repertoire/index.ts';
import { barMs, MIN_LEAD_MS } from './grid.ts';
import type { RoomSettings } from './roomCode.ts';
import { MASTER_GAIN } from '../graj/audio/voices.ts';
import { MicError, type Mic } from '../spike-nuty/audio/mic.ts';
import type { TempoListening } from '../tempo/index.ts';
import { CLOSE_DELAY_MS, START_FALLBACK_MS, startTogether, type TogetherDeps, type TogetherSession } from './session.ts';

const ROOM: RoomSettings = { pieceId: DEFAULT_PIECE.id, styleId: 'pop', bpm: 120, key: 0 }; // bar = 2000 ms
const BAR = barMs(ROOM, DEFAULT_PIECE);
/** A wall-clock moment on a bar line, in the 2020s. */
const T0 = 1_800_000_000_000 - (1_800_000_000_000 % BAR);

interface Phone {
  session: TogetherSession;
  fake: FakeBackingContext;
  clock: { t: number };
  ctx: { resume: ReturnType<typeof vi.fn>; close: ReturnType<typeof vi.fn> };
  log: string[];
  /** Resolves the pending resume() promise. */
  running: () => void;
  /** Advances wall clock and audio clock together and ticks the engine and the display. */
  run: (ms: number) => Promise<void>;
  engineOptions: EngineOptions[];
  engineSpy: { stop: ReturnType<typeof vi.fn> };
  hidden: () => void;
  timers: { fallback: () => void; fallbackCancelled: () => boolean };
}

function phone(options: { wallNow: number; audioOrigin: number; room?: RoomSettings; failStart?: boolean; realEngine?: boolean; deps?: Partial<TogetherDeps> }): Phone {
  const fake = createFakeBackingContext();
  fake.setTime(options.audioOrigin);
  const clock = { t: options.wallNow };
  const log: string[] = [];
  let resolveResume: () => void = () => {};
  const ctx = Object.assign(Object.create(fake.ctx) as object, {
    resume: vi.fn(() => {
      log.push('resume');
      return new Promise<void>((resolve) => {
        resolveResume = resolve;
      });
    }),
    close: vi.fn(() => Promise.resolve()),
  });
  const createContext = vi.fn(() => {
    log.push('context');
    return ctx as unknown as AudioContext;
  });

  const ticks: (() => void)[] = [];
  const timers: { fn: () => void; ms: number; cancelled: boolean }[] = [];
  const every = vi.fn((fn: () => void) => {
    ticks.push(fn);
    return () => {
      const at = ticks.indexOf(fn);
      if (at >= 0) ticks.splice(at, 1);
    };
  });
  const after = vi.fn((fn: () => void, ms: number) => {
    const timer = { fn, ms, cancelled: false };
    timers.push(timer);
    return () => {
      timer.cancelled = true;
    };
  });
  let hiddenCb: () => void = () => {};
  const onPageHidden = vi.fn((cb: () => void) => {
    hiddenCb = cb;
    return () => {};
  });

  const engineOptions: EngineOptions[] = [];
  const engineSpy = { stop: vi.fn() };
  const createEngine = vi.fn((c: BackingContext, initial, opts: EngineOptions) => {
    engineOptions.push(opts);
    if (options.failStart) {
      return {
        start: () => {
          throw new Error('boom');
        },
        stop: engineSpy.stop,
        onSounding: () => {},
        onChord: () => () => {},
      } as unknown as BackingEngine;
    }
    const engine = createBackingEngine(c, initial, { every: (fn) => {
      ticks.push(fn);
      return () => {
        const at = ticks.indexOf(fn);
        if (at >= 0) ticks.splice(at, 1);
      };
    } }, opts);
    const stop = engine.stop.bind(engine);
    engine.stop = () => {
      engineSpy.stop();
      stop();
    };
    return engine;
  });

  const session = startTogether({
    room: options.room ?? ROOM,
    clock: { now: () => clock.t },
    createContext,
    createEngine,
    after,
    every,
    onPageHidden,
    ...options.deps,
  });

  return {
    session,
    fake,
    clock,
    ctx,
    log,
    running: () => resolveResume(),
    async run(ms) {
      for (let elapsed = 0; elapsed < ms; elapsed += 25) {
        clock.t += 25;
        fake.advance(0.025);
        for (const fn of [...ticks]) fn();
      }
      await Promise.resolve();
    },
    engineOptions,
    engineSpy,
    hidden: () => hiddenCb(),
    timers: {
      fallback: () => timers.find((t) => t.ms === START_FALLBACK_MS)?.fn(),
      fallbackCancelled: () => timers.find((t) => t.ms === START_FALLBACK_MS)?.cancelled ?? true,
    },
  };
}

/** Wall-clock time (epoch ms) at which each scheduled note sounds, given how the phone's audio clock maps to wall time. */
function wallTimes(p: Phone, audioAtWall: { audio: number; wall: number }): number[] {
  return p.fake.started.map((s) => audioAtWall.wall + (s.at - audioAtWall.audio) * 1000);
}

const noMicNoNetwork = () => {
  const getUserMedia = vi.fn();
  Object.defineProperty(navigator, 'mediaDevices', { value: { getUserMedia }, configurable: true });
  const fetchSpy = vi.fn();
  vi.stubGlobal('fetch', fetchSpy);
  return { getUserMedia, fetchSpy };
};

afterEach(() => {
  vi.unstubAllGlobals();
  Reflect.deleteProperty(navigator, 'mediaDevices');
});

describe('start order', () => {
  it('creates exactly one context and resumes it before any await', () => {
    const p = phone({ wallNow: T0 + 100, audioOrigin: 5 });
    expect(p.log).toEqual(['context', 'resume']);
    expect(p.session.state().phase).toBe('waiting');
  });

  it('starts the engine only once the context runs, at the next bar line at least 0.3 s ahead', async () => {
    const p = phone({ wallNow: T0 + 100, audioOrigin: 5 });
    await p.run(500);
    expect(p.engineOptions).toHaveLength(0); // still suspended: nothing started, nothing scheduled
    expect(p.fake.started).toHaveLength(0);

    p.running();
    await Promise.resolve();
    await Promise.resolve();
    expect(p.engineOptions).toHaveLength(1);
    const options = p.engineOptions[0];
    // The wall clock was read when the context ran (T0 + 600): bar line is T0 + 2000, 1.4 s ahead.
    expect(options.startAtAudioTime).toBeCloseTo(5.5 + 1.4, 6);
    expect(options.startStep).toBe(8); // T0 is bar 0 of the loop, so T0 + 2000 is bar 1
    expect(options.piece).toBe(DEFAULT_PIECE);
    expect(p.session.state().startsInMs).toBeGreaterThan(0);
  });

  it('keeps at least 0.3 s of lead even when the tap is just before a bar line', async () => {
    const p = phone({ wallNow: T0 + 1900, audioOrigin: 0 });
    p.running();
    await Promise.resolve();
    await Promise.resolve();
    const lead = p.engineOptions[0].startAtAudioTime! - 0;
    expect(lead).toBeGreaterThanOrEqual(MIN_LEAD_MS / 1000 - 1e-9);
    expect(p.engineOptions[0].startStep).toBe(16); // T0 + 2000 is under the lead: the bar line after it, bar 2
  });

  it('starts anyway after the fallback when the context never reports running', async () => {
    const p = phone({ wallNow: T0 + 100, audioOrigin: 0 });
    p.timers.fallback();
    expect(p.engineOptions).toHaveLength(1);
  });

  it('counts down to the bar line and then plays with the chord and the bar of the grid', async () => {
    const p = phone({ wallNow: T0 + 100, audioOrigin: 0 });
    p.running();
    await Promise.resolve();
    await Promise.resolve();
    expect(p.session.state()).toMatchObject({ phase: 'waiting', chord: null });
    expect(p.session.state().startsInMs).toBe(1900);
    await p.run(1000);
    expect(p.session.state().startsInMs).toBeLessThan(1000);
    await p.run(1200);
    // Wall clock is T0 + 2300: 300 ms into bar 1, which opens on G7 and ends on C.
    expect(p.session.state()).toMatchObject({ phase: 'playing', startsInMs: null, chord: 'G7', nextChord: 'C', barInPiece: 1 });
    await p.run(2000); // T0 + 4300: bar 2 is all C
    expect(p.session.state()).toMatchObject({ barInPiece: 2, chord: 'C', nextChord: 'G7' });
    await p.run(2000); // T0 + 6300: bar 3 opens on G7
    expect(p.session.state()).toMatchObject({ barInPiece: 3, chord: 'G7', nextChord: 'C' });
    await p.run(1000); // T0 + 7300: second half of bar 3
    expect(p.session.state()).toMatchObject({ barInPiece: 3, chord: 'C', nextChord: 'G7' });
    await p.run(1000); // T0 + 8300: the loop wraps to bar 0
    expect(p.session.state()).toMatchObject({ barInPiece: 0, chord: 'C', nextChord: 'G7' });
  });

  it('hands the room settings to the engine unchanged and offers no setter', async () => {
    const p = phone({ wallNow: T0 + 100, audioOrigin: 0, room: { ...ROOM, styleId: 'ska', bpm: 85, key: 4 } });
    p.running();
    await Promise.resolve();
    await Promise.resolve();
    expect(p.session.state().settings).toEqual({ ...ROOM, styleId: 'ska', bpm: 85, key: 4 });
    expect(Object.keys(p.session).sort()).toEqual(['setOutput', 'state', 'stop', 'subscribe']);
  });
});

describe('shared grid', () => {
  it('two phones started at different moments, with different audio-clock origins, sound the same notes at the same wall-clock time', async () => {
    const a = phone({ wallNow: T0 + 100, audioOrigin: 5 });
    const b = phone({ wallNow: T0 + 1500, audioOrigin: 900.25 });
    for (const p of [a, b]) {
      p.running();
      await Promise.resolve();
      await Promise.resolve();
    }
    const startA = { audio: a.fake.ctx.currentTime, wall: a.clock.t };
    const startB = { audio: b.fake.ctx.currentTime, wall: b.clock.t };
    // Both wall clocks advance in lock-step (ms); run both for 4.5 s.
    await a.run(4500);
    await b.run(4500 - 1400); // b's wall clock is 1.4 s ahead of a's: same real moment
    expect(a.clock.t).toBe(T0 + 100 + 4500);
    expect(b.clock.t).toBe(T0 + 1500 + 3100);

    const timesA = wallTimes(a, startA);
    const timesB = wallTimes(b, startB);
    expect(timesA.length).toBeGreaterThan(0);
    // Compare the notes both phones scheduled up to the first 2 s of the music: identical wall times.
    const horizon = T0 + 2000 + 2000;
    const inWindowA = a.fake.started.map((s, i) => ({ s, w: timesA[i] })).filter((x) => x.w < horizon);
    const inWindowB = b.fake.started.map((s, i) => ({ s, w: timesB[i] })).filter((x) => x.w < horizon);
    expect(inWindowA.length).toBe(inWindowB.length);
    expect(inWindowA.length).toBeGreaterThan(0);
    inWindowA.forEach((x, i) => {
      expect(x.w).toBeCloseTo(inWindowB[i].w, 3);
      expect(x.s.kind).toBe(inWindowB[i].s.kind);
      expect(x.s.hz).toBeCloseTo(inWindowB[i].s.hz, 6);
    });
    // The first note lands on the bar line.
    expect(Math.min(...inWindowA.map((x) => x.w))).toBeCloseTo(T0 + 2000, 3);
    expect(a.session.state().chord).toBe(b.session.state().chord);
    expect(a.session.state().barInPiece).toBe(b.session.state().barInPiece);
  });
});

describe('staying on the grid and ending', () => {
  it('after a stall the engine resyncs onto the next bar line', async () => {
    const p = phone({ wallNow: T0 + 100, audioOrigin: 0 });
    p.running();
    await Promise.resolve();
    await Promise.resolve();
    await p.run(2500);
    const resync = p.engineOptions[0].resync!;
    // A stalled phone: wall and audio clocks jump 7 s (the tab was throttled), then it wakes up at T0+9.6 s.
    p.clock.t += 7000;
    p.fake.advance(7);
    const before = p.fake.started.length;
    const line = resync();
    // Next bar line at least 0.3 s ahead: T0 + 10000 (bars are 2000 ms; now is T0 + 9600).
    expect(line.audioTime - p.fake.ctx.currentTime).toBeCloseTo((T0 + 10000 - p.clock.t) / 1000, 6);
    expect(line.audioTime - p.fake.ctx.currentTime).toBeGreaterThanOrEqual(0.3 - 1e-9);
    expect(line.step % 8).toBe(0);
    expect(line.step).toBe(((10000 / 2000) % 4) * 8);
    // And the engine follows it by itself on the next tick.
    await p.run(50);
    await p.run(500);
    expect(p.fake.started.length).toBeGreaterThan(before);
  });

  it('Stop ends once, closes the context after the ramp and schedules nothing afterwards', async () => {
    const p = phone({ wallNow: T0 + 100, audioOrigin: 0 });
    p.running();
    await Promise.resolve();
    await Promise.resolve();
    await p.run(2500);
    const states: string[] = [];
    p.session.subscribe((s) => states.push(s.phase));
    p.session.stop();
    p.session.stop();
    expect(p.engineSpy.stop).toHaveBeenCalledTimes(1);
    expect(states.filter((s) => s === 'ended')).toHaveLength(1);
    expect(p.session.state()).toMatchObject({ phase: 'ended', startsInMs: null });
    const scheduled = p.fake.started.length;
    await p.run(2000);
    expect(p.fake.started.length).toBe(scheduled);
    expect(p.ctx.close).not.toHaveBeenCalled();
  });

  it('closes the context after the ramp delay', async () => {
    vi.useFakeTimers();
    try {
      const fake = createFakeBackingContext();
      const close = vi.fn(() => Promise.resolve());
      const ctx = Object.assign(Object.create(fake.ctx) as object, { resume: () => Promise.resolve(), close });
      const session = startTogether({
        room: ROOM,
        clock: { now: () => T0 },
        createContext: () => ctx as unknown as AudioContext,
        createEngine: (c, initial, options) => createBackingEngine(c, initial, {}, options),
        onPageHidden: () => () => {},
      });
      await vi.advanceTimersByTimeAsync(10);
      session.stop();
      expect(close).not.toHaveBeenCalled();
      await vi.advanceTimersByTimeAsync(CLOSE_DELAY_MS + 10);
      expect(close).toHaveBeenCalledTimes(1);
    } finally {
      vi.useRealTimers();
    }
  });

  it('a hidden page ends the session once', async () => {
    const p = phone({ wallNow: T0 + 100, audioOrigin: 0 });
    p.running();
    await Promise.resolve();
    await Promise.resolve();
    p.hidden();
    p.hidden();
    expect(p.session.state().phase).toBe('ended');
    expect(p.engineSpy.stop).toHaveBeenCalledTimes(1);
  });

  it('an engine error ends the session once and nothing is left running', async () => {
    const p = phone({ wallNow: T0 + 100, audioOrigin: 0, failStart: true });
    p.running();
    await Promise.resolve();
    await Promise.resolve();
    expect(p.session.state().phase).toBe('ended');
    expect(p.engineSpy.stop).toHaveBeenCalledTimes(1);
    p.session.stop();
    expect(p.engineSpy.stop).toHaveBeenCalledTimes(1);
  });

  it('stopping before the context ever ran starts no engine, even if it runs later', async () => {
    const p = phone({ wallNow: T0 + 100, audioOrigin: 0 });
    p.session.stop();
    p.running();
    await Promise.resolve();
    await Promise.resolve();
    p.timers.fallback();
    expect(p.engineOptions).toHaveLength(0);
    expect(p.session.state().phase).toBe('ended');
  });
});

describe('no microphone on the speaker, no network', () => {
  it('a whole session on the speaker calls neither getUserMedia nor fetch', async () => {
    const { getUserMedia, fetchSpy } = noMicNoNetwork();
    const p = phone({ wallNow: T0 + 100, audioOrigin: 0 });
    p.running();
    await Promise.resolve();
    await Promise.resolve();
    await p.run(6000);
    expect(p.session.state().phase).toBe('playing');
    p.session.stop();
    await p.run(500);
    expect(getUserMedia).not.toHaveBeenCalled();
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});

/** The levels the master gain was ramped to. */
const ramps = (calls: { method: string; args: number[] }[]) =>
  calls.filter((c) => c.method === 'linearRampToValueAtTime').map((c) => c.args[0]);

/** Fakes for the microphone and the tempo listener, with a log of what was opened and closed. */
function micFakes() {
  const log: string[] = [];
  let resolveMic: (mic: Mic) => void = () => {};
  let rejectMic: (error: unknown) => void = () => {};
  const mic: Mic = { source: {} as MediaStreamAudioSourceNode, stop: vi.fn(() => void log.push('mic stop')) };
  const openMic = vi.fn<(ctx: AudioContext) => Promise<Mic>>(() => {
    log.push('openMic');
    return new Promise<Mic>((resolve, reject) => {
      resolveMic = resolve;
      rejectMic = reject;
    });
  });
  const listening: { args: Parameters<TogetherDeps['listenForTempo']>[0]; stop: ReturnType<typeof vi.fn> }[] = [];
  const listenForTempo = vi.fn((args: Parameters<TogetherDeps['listenForTempo']>[0]): TempoListening => {
    log.push('listen');
    const stop = vi.fn(() => void log.push('listener stop'));
    listening.push({ args, stop });
    return { setReference: () => {}, stop };
  });
  return {
    log,
    mic,
    openMic,
    listenForTempo,
    listening,
    open: async (m: Mic = mic) => {
      resolveMic(m);
      await Promise.resolve();
      await Promise.resolve();
    },
    refuse: async (error: unknown) => {
      rejectMic(error);
      await Promise.resolve();
      await Promise.resolve();
    },
  };
}

describe('output choice and the microphone on demand', () => {
  const started = async (fakes: ReturnType<typeof micFakes>, extra: { realRoom?: RoomSettings } = {}) => {
    const p = phone({
      wallNow: T0 + 100,
      audioOrigin: 0,
      room: extra.realRoom,
      deps: { openMic: fakes.openMic, listenForTempo: fakes.listenForTempo },
    });
    p.running();
    await Promise.resolve();
    await Promise.resolve();
    return p;
  };

  it('on the speaker the microphone is never opened, and the state starts on the speaker', async () => {
    const { getUserMedia } = noMicNoNetwork();
    const fakes = micFakes();
    const p = await started(fakes);
    await p.run(3000);
    expect(p.session.state()).toMatchObject({ output: 'speaker', tempo: { status: 'opening', bpm: null } });
    p.session.setOutput('speaker');
    expect(fakes.openMic).not.toHaveBeenCalled();
    expect(fakes.listenForTempo).not.toHaveBeenCalled();
    expect(getUserMedia).not.toHaveBeenCalled();
  });

  it.each(['headphones', 'off'] as const)('choosing %s opens the microphone in the same synchronous step', async (output) => {
    const fakes = micFakes();
    const p = await started(fakes);
    p.session.setOutput(output);
    expect(fakes.openMic).toHaveBeenCalledTimes(1); // before any await
    expect(fakes.openMic.mock.calls[0][0]).toBe(p.ctx);
    expect(p.session.state()).toMatchObject({ output, tempo: { status: 'opening', bpm: null } });
    await fakes.open();
    expect(fakes.listenForTempo).toHaveBeenCalledTimes(1);
    expect(fakes.listening[0].args).toMatchObject({ source: fakes.mic.source, referenceBpm: ROOM.bpm });
    expect(p.session.state().tempo).toEqual({ status: 'listening', bpm: null });
  });

  it('a choice made before the context runs opens the microphone at once, in the tap', () => {
    const fakes = micFakes();
    const p = phone({ wallNow: T0 + 100, audioOrigin: 0, deps: { openMic: fakes.openMic, listenForTempo: fakes.listenForTempo } });
    p.session.setOutput('headphones');
    expect(fakes.openMic).toHaveBeenCalledTimes(1);
    expect(p.engineOptions).toHaveLength(0);
  });

  it('shows the readings of the listener and keeps them out of the room', async () => {
    const fakes = micFakes();
    const p = await started(fakes);
    p.session.setOutput('headphones');
    await fakes.open();
    fakes.listening[0].args.onTempo(118);
    expect(p.session.state().tempo).toEqual({ status: 'listening', bpm: 118 });
    fakes.listening[0].args.onTempo(null);
    expect(p.session.state().tempo).toEqual({ status: 'listening', bpm: null });
    expect(p.session.state().settings).toEqual(ROOM);
    fakes.listening[0].args.onFailed();
    expect(p.session.state().tempo).toEqual({ status: 'other', bpm: null });
  });

  it('returning to the speaker stops the listener and then the microphone', async () => {
    const fakes = micFakes();
    const p = await started(fakes);
    p.session.setOutput('headphones');
    await fakes.open();
    fakes.log.length = 0;
    p.session.setOutput('speaker');
    expect(fakes.log).toEqual(['listener stop', 'mic stop']);
    expect(p.session.state()).toMatchObject({ output: 'speaker', tempo: { status: 'opening', bpm: null } });
    // Idempotent, and a new choice opens a new microphone.
    p.session.setOutput('speaker');
    expect(fakes.mic.stop).toHaveBeenCalledTimes(1);
    p.session.setOutput('headphones');
    expect(fakes.openMic).toHaveBeenCalledTimes(2);
  });

  it('switching between headphones and no backing keeps the one microphone', async () => {
    const fakes = micFakes();
    const p = await started(fakes);
    p.session.setOutput('headphones');
    await fakes.open();
    p.session.setOutput('off');
    expect(fakes.openMic).toHaveBeenCalledTimes(1);
    expect(fakes.mic.stop).not.toHaveBeenCalled();
    expect(fakes.listenForTempo).toHaveBeenCalledTimes(1);
  });

  it('ending the session stops the listener, then the microphone, once', async () => {
    const fakes = micFakes();
    const p = await started(fakes);
    p.session.setOutput('off');
    await fakes.open();
    fakes.log.length = 0;
    p.session.stop();
    expect(fakes.log).toEqual(['listener stop', 'mic stop']);
    p.session.stop();
    expect(fakes.mic.stop).toHaveBeenCalledTimes(1);
    expect(fakes.listening[0].stop).toHaveBeenCalledTimes(1);
    p.session.setOutput('headphones'); // after the end: nothing opens
    expect(fakes.openMic).toHaveBeenCalledTimes(1);
  });

  it('a hidden page ends the session and lets go of the microphone', async () => {
    const fakes = micFakes();
    const p = await started(fakes);
    p.session.setOutput('headphones');
    await fakes.open();
    p.hidden();
    expect(p.session.state().phase).toBe('ended');
    expect(fakes.mic.stop).toHaveBeenCalledTimes(1);
  });

  it('a microphone that opens after the session ended is closed at once, without a listener', async () => {
    const fakes = micFakes();
    const p = await started(fakes);
    p.session.setOutput('headphones');
    p.session.stop();
    await fakes.open();
    expect(fakes.mic.stop).toHaveBeenCalledTimes(1);
    expect(fakes.listenForTempo).not.toHaveBeenCalled();
  });

  it('a microphone that opens after the choice went back to the speaker is closed at once', async () => {
    const fakes = micFakes();
    const p = await started(fakes);
    p.session.setOutput('headphones');
    p.session.setOutput('speaker');
    await fakes.open();
    expect(fakes.mic.stop).toHaveBeenCalledTimes(1);
    expect(fakes.listenForTempo).not.toHaveBeenCalled();
    expect(p.session.state().tempo.status).toBe('opening');
  });

  it('no backing mutes the engine, and the speaker brings it back', async () => {
    const fakes = micFakes();
    const p = await started(fakes);
    await p.run(500);
    const master = p.fake.gains[0].gain;
    expect(ramps(master.calls)).toEqual([]);
    p.session.setOutput('off');
    await p.run(500);
    expect(ramps(master.calls)).toEqual([0]);
    p.session.setOutput('speaker');
    await p.run(500);
    expect(ramps(master.calls)).toEqual([0, MASTER_GAIN]);
  });

  it('headphones leave the backing on', async () => {
    const fakes = micFakes();
    const p = await started(fakes);
    await p.run(500);
    p.session.setOutput('headphones');
    await p.run(500);
    expect(ramps(p.fake.gains[0].gain.calls)).toEqual([]);
  });

  it('a choice of no backing made before the engine exists is applied at start', async () => {
    const fakes = micFakes();
    const p = phone({ wallNow: T0 + 100, audioOrigin: 0, deps: { openMic: fakes.openMic, listenForTempo: fakes.listenForTempo } });
    p.session.setOutput('off');
    expect(p.engineOptions).toHaveLength(0);
    p.running();
    await Promise.resolve();
    await Promise.resolve();
    expect(p.engineOptions).toHaveLength(1);
    expect(p.fake.gains[0].gain.value).toBe(0);
  });

  it.each([
    ['denied', new MicError('denied')],
    ['unavailable', new MicError('unavailable')],
    ['other', new Error('boom')],
  ] as const)('a refused microphone (%s) sets the status and playing goes on', async (status, error) => {
    const fakes = micFakes();
    const p = await started(fakes);
    p.session.setOutput('headphones');
    await fakes.refuse(error);
    expect(p.session.state().tempo).toEqual({ status, bpm: null });
    expect(fakes.listenForTempo).not.toHaveBeenCalled();
    await p.run(3000);
    expect(p.session.state().phase).toBe('playing');
    // The player can try again.
    p.session.setOutput('speaker');
    p.session.setOutput('headphones');
    expect(fakes.openMic).toHaveBeenCalledTimes(2);
  });

  it('a microphone that throws at once is read as a failure, not a crash', async () => {
    const fakes = micFakes();
    fakes.openMic.mockImplementationOnce(() => {
      throw new Error('sync');
    });
    const p = await started(fakes);
    p.session.setOutput('headphones');
    await Promise.resolve();
    await Promise.resolve();
    expect(p.session.state().tempo).toEqual({ status: 'other', bpm: null });
    expect(p.session.state().phase).not.toBe('ended');
  });

  it('keeps the room locked: the settings never change with the choice', async () => {
    const fakes = micFakes();
    const p = await started(fakes);
    p.session.setOutput('off');
    await fakes.open();
    expect(p.session.state().settings).toEqual(ROOM);
    expect(p.engineOptions).toHaveLength(1);
  });

  it('a whole session with headphones and no backing makes no network request', async () => {
    const { fetchSpy } = noMicNoNetwork();
    const fakes = micFakes();
    const p = await started(fakes);
    p.session.setOutput('headphones');
    await fakes.open();
    p.session.setOutput('off');
    await p.run(3000);
    p.session.setOutput('speaker');
    p.session.stop();
    await p.run(500);
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
