import { describe, expect, it, vi } from 'vitest';
import {
  MicError,
  startListening,
  type ListenerDeps,
  type ListeningState,
  type PitchReader,
} from './listener.ts';

interface Rig {
  deps: Partial<ListenerDeps>;
  clock: { ms: number };
  /** Advance the fake clock by one poll and run the poll. */
  tick(n?: number): void;
  hide(): void;
  setSignal(signal: { level: number; clarity: number }): void;
  mic: { stop: ReturnType<typeof vi.fn>; source: { connect: ReturnType<typeof vi.fn>; disconnect: ReturnType<typeof vi.fn> } };
  ctx: { close: ReturnType<typeof vi.fn>; resume: ReturnType<typeof vi.fn> };
  release: ReturnType<typeof vi.fn>;
  listeners: { count: number };
}

// 2026-12-06 12:00 local, a Sunday.
const T0 = new Date(2026, 11, 6, 12, 0, 0).getTime();

function rig(): Rig {
  const clock = { ms: T0 };
  let poll: (() => void) | null = null;
  let hidden: (() => void) | null = null;
  const signal = { level: 0, clarity: 0 };
  const listeners = { count: 0 };

  const ctx = {
    sampleRate: 48_000,
    resume: vi.fn(() => Promise.resolve()),
    close: vi.fn(() => Promise.resolve()),
    createAnalyser: () => ({
      fftSize: 0,
      getFloatTimeDomainData(buffer: Float32Array) {
        buffer.fill(signal.level);
      },
    }),
  };
  const mic = {
    stop: vi.fn(),
    source: { connect: vi.fn(), disconnect: vi.fn() },
  };
  const release = vi.fn(() => Promise.resolve());
  const detector: PitchReader = {
    findPitch: () => [signal.clarity > 0 ? 440 : 0, signal.clarity],
  };

  const deps: Partial<ListenerDeps> = {
    createContext: () => ctx as unknown as AudioContext,
    openMic: () => Promise.resolve(mic as never),
    createDetector: () => detector,
    now: () => new Date(clock.ms),
    every(fn) {
      poll = fn;
      return () => {
        poll = null;
      };
    },
    onPageHidden(cb) {
      hidden = cb;
      listeners.count += 1;
      return () => {
        hidden = null;
        listeners.count -= 1;
      };
    },
    requestWakeLock: () => Promise.resolve({ release }),
  };

  return {
    deps,
    clock,
    tick(n = 1) {
      for (let i = 0; i < n; i += 1) {
        clock.ms += 20;
        poll?.();
      }
    },
    hide: () => hidden?.(),
    setSignal(s) {
      signal.level = s.level;
      signal.clarity = s.clarity;
    },
    mic,
    ctx,
    release,
    listeners,
  };
}

// A loud steady tone: rms 0.1 is -20 dB.
const TONE = { level: 0.1, clarity: 0.9 };
const SILENCE = { level: 0.0001, clarity: 0 };

describe('startListening', () => {
  it('rejects with the MicError kind from the microphone and closes the context', async () => {
    const r = rig();
    r.deps.openMic = () => Promise.reject(new MicError('denied'));
    await expect(startListening(r.deps)).rejects.toMatchObject({ name: 'MicError', kind: 'denied' });
    expect(r.ctx.close).toHaveBeenCalled();
  });

  it('maps an unknown failure to MicError other', async () => {
    const r = rig();
    r.deps.openMic = () => Promise.reject(new Error('boom'));
    await expect(startListening(r.deps)).rejects.toMatchObject({ kind: 'other' });
  });

  it('creates the context and asks for the microphone before awaiting anything', () => {
    const r = rig();
    const createContext = vi.fn(r.deps.createContext);
    const openMic = vi.fn(r.deps.openMic);
    void startListening({ ...r.deps, createContext, openMic });
    expect(createContext).toHaveBeenCalledTimes(1);
    expect(openMic).toHaveBeenCalledTimes(1);
  });

  it('advances played time on a heard stream and reports playing live', async () => {
    const r = rig();
    const listening = await startListening(r.deps);
    const states: ListeningState[] = [];
    listening.subscribe((s) => states.push(s));
    expect(states[0]).toMatchObject({ playing: false, playedMs: 0, elapsedMs: 0, finished: null });

    r.setSignal(SILENCE);
    r.tick(10);
    r.setSignal(TONE);
    r.tick(100);
    const last = states[states.length - 1];
    expect(last.playing).toBe(true);
    expect(last.playedMs).toBeGreaterThan(1800);
    expect(last.elapsedMs).toBe(110 * 20);
    expect(last.finished).toBeNull();
  });

  it('hands the open microphone source to another listener, once, and keeps the time on relearnRoom', async () => {
    const r = rig();
    const onMic = vi.fn();
    const listening = await startListening({ ...r.deps, onMic });
    expect(onMic).toHaveBeenCalledTimes(1);
    expect(onMic).toHaveBeenCalledWith(r.mic.source);

    r.setSignal(SILENCE);
    r.tick(10);
    r.setSignal(TONE);
    r.tick(100);
    const before = listening.stop().playedMs;
    expect(before).toBeGreaterThan(1800);

    const again = await startListening(r.deps);
    r.setSignal(SILENCE);
    r.tick(10);
    r.setSignal(TONE);
    r.tick(100);
    again.relearnRoom();
    // The steady tone is now the room: nothing more is counted from it.
    r.tick(100);
    expect(again.stop().playedMs).toBeLessThan(before + 300);
  });

  it('stop returns the finished session with local day, played and total time', async () => {
    const r = rig();
    const listening = await startListening(r.deps);
    r.setSignal(SILENCE);
    r.tick(10);
    r.setSignal(TONE);
    r.tick(150);
    const session = listening.stop();
    expect(session.day).toBe('2026-12-06');
    expect(session.startedAt).toBe(new Date(T0).toISOString());
    expect(session.totalMs).toBe(160 * 20);
    expect(session.playedMs).toBeGreaterThan(2800);
    expect(session.playedMs).toBeLessThanOrEqual(session.totalMs);
    expect(r.mic.stop).toHaveBeenCalledTimes(1);
    expect(r.ctx.close).toHaveBeenCalledTimes(1);
    expect(r.listeners.count).toBe(0);
  });

  it('finalizing twice returns the same session and stops the mic once', async () => {
    const r = rig();
    const listening = await startListening(r.deps);
    r.tick(5);
    const first = listening.stop();
    r.tick(50);
    const second = listening.stop();
    expect(second).toBe(first);
    expect(r.mic.stop).toHaveBeenCalledTimes(1);
  });

  it('a hidden page finalizes the session once and tells subscribers', async () => {
    const r = rig();
    const listening = await startListening(r.deps);
    const finals: ListeningState[] = [];
    listening.subscribe((s) => {
      if (s.finished) finals.push(s);
    });
    r.setSignal(SILENCE);
    r.tick(5);
    r.setSignal(TONE);
    r.tick(60);
    r.hide();
    r.hide();
    r.tick(20);
    expect(finals).toHaveLength(1);
    expect(finals[0].finished?.playedMs).toBeGreaterThan(0);
    expect(r.mic.stop).toHaveBeenCalledTimes(1);
    // Counting stopped with the page: later ticks do not extend the session.
    expect(listening.stop()).toBe(finals[0].finished);
  });

  it('requests a wake lock and releases it on stop', async () => {
    const r = rig();
    const listening = await startListening(r.deps);
    await Promise.resolve();
    await Promise.resolve();
    listening.stop();
    expect(r.release).toHaveBeenCalledTimes(1);
  });

  it('ignores a refused wake lock', async () => {
    const r = rig();
    r.deps.requestWakeLock = () => Promise.resolve(null);
    const listening = await startListening(r.deps);
    expect(() => listening.stop()).not.toThrow();
  });

  it('unsubscribe stops further updates', async () => {
    const r = rig();
    const listening = await startListening(r.deps);
    const cb = vi.fn();
    const off = listening.subscribe(cb);
    off();
    cb.mockClear();
    r.tick(3);
    expect(cb).not.toHaveBeenCalled();
  });

  it('calls onFrame once per poll with the frame and the heard verdict, and not after stop', async () => {
    const r = rig();
    const onFrame = vi.fn();
    const listening = await startListening({ ...r.deps, onFrame });
    r.setSignal(SILENCE);
    r.tick(3);
    expect(onFrame).toHaveBeenCalledTimes(3);
    expect(onFrame.mock.calls[0][0]).toMatchObject({ timeMs: 20, hz: null, clarity: 0 });
    expect(onFrame.mock.calls.every(([, heard]) => heard === false)).toBe(true);

    r.setSignal(TONE);
    r.tick(2);
    expect(onFrame).toHaveBeenCalledTimes(5);
    const [frame, heard] = onFrame.mock.calls[4];
    expect(heard).toBe(true);
    expect(frame.hz).toBe(440);
    expect(frame.timeMs).toBe(100);
    expect(frame.levelDb).toBeCloseTo(-20, 0);

    listening.stop();
    r.tick(5);
    expect(onFrame).toHaveBeenCalledTimes(5);
  });

  it('works without onFrame', async () => {
    const r = rig();
    await startListening(r.deps);
    expect(() => r.tick(3)).not.toThrow();
  });
});
