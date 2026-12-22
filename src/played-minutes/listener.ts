// Browser glue of the played-minutes counter: opens the microphone with the
// spike's `openMic`, polls an AnalyserNode about every 20 ms with pitchy and
// feeds each frame to the counter. No frame is stored: only the counter's
// running totals live here, so memory stays constant in a long session.
//
// Finalizing goes through one path (`finalize`) whether the player taps Stop or
// the page is hidden / closed: iOS suspends the microphone in the background,
// and a session must not keep counting then.
import { PitchDetector } from 'pitchy';
import { createAudioContext, MicError, openMic, type Mic } from '../spike-nuty/audio/mic.ts';
import { dayKey } from '../practice/week.ts';
import { createPlayedCounter } from './counter.ts';
import type { HeardFrame } from './heard.ts';

export { MicError, type MicErrorKind } from '../spike-nuty/audio/mic.ts';

const FFT_SIZE = 2048;
const POLL_MS = 20;
const SILENCE_DB = -100;

export interface FinishedSession {
  startedAt: string;
  endedAt: string;
  /** Local calendar date of the start, `YYYY-MM-DD`. */
  day: string;
  playedMs: number;
  totalMs: number;
}

export interface ListeningState {
  /** An instrument is heard right now (rests up to the bridge gap still count as playing). */
  playing: boolean;
  playedMs: number;
  elapsedMs: number;
  /** Set once, when the session ended (Stop, page hidden or page closed). */
  finished: FinishedSession | null;
}

export interface Listening {
  /** Calls `cb` now and after every poll; returns the unsubscribe function. */
  subscribe(cb: (state: ListeningState) => void): () => void;
  /** The sound around the player changed (the backing came back on the speaker): learn the room again. */
  relearnRoom(): void;
  /** Ends the session. Idempotent: later calls return the same session. */
  stop(): FinishedSession;
}

export interface PitchReader {
  findPitch(input: Float32Array, sampleRate: number): [number, number];
}

export interface WakeLockHandle {
  release(): Promise<void>;
}

export interface ListenerDeps {
  createContext: () => AudioContext;
  openMic: (ctx: AudioContext) => Promise<Mic>;
  createDetector: (size: number) => PitchReader;
  now: () => Date;
  /** Runs `fn` about every `ms`; returns the cancel function. */
  every: (fn: () => void, ms: number) => () => void;
  /** Calls `cb` when the page is hidden or closed; returns the unsubscribe function. */
  onPageHidden: (cb: () => void) => () => void;
  /** Best-effort screen wake lock; resolves to null when unsupported or refused. */
  requestWakeLock: () => Promise<WakeLockHandle | null>;
  /**
   * Optional: called once per poll with the frame and whether the heard gate
   * accepted it, right after the counter. Never called after the session
   * finalized. Nothing is stored here; the caller decides what to keep.
   */
  onFrame?: (frame: HeardFrame, heard: boolean) => void;
  /** Optional: called once with the open microphone, for another listener on the same context. */
  onMic?: (source: AudioNode) => void;
}

function defaultOnPageHidden(cb: () => void): () => void {
  const onVisibility = () => {
    if (document.visibilityState === 'hidden') cb();
  };
  document.addEventListener('visibilitychange', onVisibility);
  window.addEventListener('pagehide', cb);
  return () => {
    document.removeEventListener('visibilitychange', onVisibility);
    window.removeEventListener('pagehide', cb);
  };
}

async function defaultRequestWakeLock(): Promise<WakeLockHandle | null> {
  try {
    const wakeLock = (navigator as Navigator & { wakeLock?: { request(type: 'screen'): Promise<WakeLockHandle> } })
      .wakeLock;
    return wakeLock ? await wakeLock.request('screen') : null;
  } catch {
    return null;
  }
}

const defaultDeps: ListenerDeps = {
  createContext: createAudioContext,
  openMic,
  createDetector: (size) => PitchDetector.forFloat32Array(size),
  now: () => new Date(),
  every(fn, ms) {
    const id = setInterval(fn, ms);
    return () => clearInterval(id);
  },
  onPageHidden: defaultOnPageHidden,
  requestWakeLock: defaultRequestWakeLock,
};

function levelDbOf(buffer: Float32Array): number {
  let sum = 0;
  for (let i = 0; i < buffer.length; i += 1) sum += buffer[i] * buffer[i];
  const rms = Math.sqrt(sum / buffer.length);
  return rms > 0 ? Math.max(SILENCE_DB, 20 * Math.log10(rms)) : SILENCE_DB;
}

/**
 * Starts listening. Call it inside the Start tap: the AudioContext and
 * getUserMedia are requested before the first await (iOS needs the gesture).
 * Rejects with the spike's `MicError` (`denied`, `unavailable`, `other`).
 */
export async function startListening(deps: Partial<ListenerDeps> = {}): Promise<Listening> {
  const d: ListenerDeps = { ...defaultDeps, ...deps };

  const ctx = d.createContext();
  const resumed = Promise.resolve(ctx.resume()).catch(() => {
    throw new MicError('other', 'audio context did not resume');
  });
  resumed.catch(() => {}); // surfaced below; avoids an unhandled rejection meanwhile
  let mic: Mic;
  try {
    mic = await d.openMic(ctx);
    await resumed;
  } catch (error) {
    void ctx.close?.()?.catch?.(() => {});
    throw error instanceof MicError ? error : new MicError('other', String(error));
  }

  const analyser = ctx.createAnalyser();
  analyser.fftSize = FFT_SIZE;
  mic.source.connect(analyser);
  d.onMic?.(mic.source);
  const buffer = new Float32Array(FFT_SIZE);
  const detector = d.createDetector(FFT_SIZE);
  const counter = createPlayedCounter();

  const startedAt = d.now();
  const startMs = startedAt.getTime();
  const subscribers = new Set<(state: ListeningState) => void>();
  let playing = false;
  let finished: FinishedSession | null = null;
  let wakeLock: WakeLockHandle | null = null;

  const snapshot = (): ListeningState => ({
    playing,
    playedMs: finished ? finished.playedMs : counter.playedMs(),
    elapsedMs: finished ? finished.totalMs : Math.max(0, d.now().getTime() - startMs),
    finished,
  });
  const emit = () => {
    const state = snapshot();
    for (const cb of [...subscribers]) cb(state);
  };

  const poll = () => {
    analyser.getFloatTimeDomainData(buffer);
    const [hz, clarity] = detector.findPitch(buffer, ctx.sampleRate);
    const frame: HeardFrame = {
      timeMs: d.now().getTime() - startMs,
      hz: Number.isFinite(hz) && hz > 0 ? hz : null,
      clarity: Number.isFinite(clarity) ? clarity : 0,
      levelDb: levelDbOf(buffer),
    };
    const result = counter.push(frame);
    playing = result.playing;
    if (!finished) d.onFrame?.(frame, result.heard);
    emit();
  };

  const cancelPoll = d.every(poll, POLL_MS);
  const removePageListener = d.onPageHidden(() => finalize());

  d.requestWakeLock().then(
    (lock) => {
      if (finished) void lock?.release().catch(() => {});
      else wakeLock = lock;
    },
    () => {},
  );

  function finalize(): FinishedSession {
    if (finished) return finished;
    cancelPoll();
    removePageListener();
    try {
      mic.source.disconnect(analyser);
    } catch {
      // Already disconnected; nothing to undo.
    }
    mic.stop();
    void ctx.close?.()?.catch?.(() => {});
    void wakeLock?.release().catch(() => {});
    wakeLock = null;

    const endedAt = d.now();
    const totalMs = Math.max(0, endedAt.getTime() - startMs);
    playing = false;
    finished = {
      startedAt: startedAt.toISOString(),
      endedAt: endedAt.toISOString(),
      day: dayKey(startedAt),
      playedMs: Math.min(counter.playedMs(), totalMs),
      totalMs,
    };
    emit();
    return finished;
  }

  return {
    subscribe(cb) {
      subscribers.add(cb);
      cb(snapshot());
      return () => {
        subscribers.delete(cb);
      };
    },
    relearnRoom: () => counter.relearnRoom(),
    stop: finalize,
  };
}
