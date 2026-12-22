/**
 * The Dograj session: one recording run with a single end path.
 *
 * `startTake` is called synchronously inside the "Nagrywaj" tap. Before its
 * first await it creates and resumes the audio context and asks for the
 * microphone (iOS needs both inside the gesture). Everything else awaits
 * after that: the base preparation (backing render or track decode) and the worklet module load.
 *
 * Every end (Skończ, the base ending, the page hidden or closed, unmount)
 * funnels into one finalize, in this order: stop the capture, the tempo listener and the mic, stop
 * the base, build the layer, count the played minutes and save the PlaySession,
 * save the take. The PlaySession is saved even when the take write fails.
 */
import { createAudioContext, MicError, openMic, type Mic, type MicErrorKind } from '../spike-nuty/audio/mic.ts';
import {
  countPlayedMs,
  createIndexedDbPlaySessionStore,
  type PlaySessionStore,
} from '../played-minutes/index.ts';
import { dayKey } from '../practice/week.ts';
import { listenForTempo, NO_TEMPO, type LiveTempo, type TempoListening } from '../tempo/index.ts';
import { loadRecorderWorklet, recordOver, type RecordedLayer, type Recording } from './audio/recorder.ts';
import { encodePcm } from './pcm.ts';
import { countInMsOf, prepareBase, type PreparedBase } from './base.ts';
import type { Take, TakeBase } from './take.ts';
import { createIndexedDbTakeStore, type TakeStore } from './takeStore.ts';
import type { TrackStore } from './trackStore.ts';

export type TakePhase = 'preparing' | 'count-in' | 'recording' | 'finishing' | 'done' | 'mic-failed' | 'prepare-failed';
export type TakeResult = 'saved' | 'save-failed' | 'too-short';

export interface TakeState {
  phase: TakePhase;
  /** Time since the end of the count-in, ms. */
  elapsedMs: number;
  result: TakeResult | null;
  /** The recorded take, with its PCM for immediate listening (also when saving failed). */
  take: Take | null;
  pcm: ArrayBuffer | null;
  /** Why the microphone could not be used (phase `mic-failed`). */
  micError: MicErrorKind | null;
  /** Minutes counted over the recording. */
  playedMs: number;
  /** The tempo played; read only when the base plays in headphones. */
  tempo: LiveTempo;
}

export interface TakeSession {
  state(): TakeState;
  /** Calls `cb` now and after every change; returns the unsubscribe function. */
  subscribe(cb: (state: TakeState) => void): () => void;
  /** Ends the take. Idempotent. */
  stop(): void;
}

export interface TakeDeps {
  instrument: string;
  base: TakeBase;
  createContext: () => AudioContext;
  openMic: (ctx: AudioContext) => Promise<Mic>;
  /** The base sounds in headphones, so the microphone can hear the player alone. Default false. */
  headphones?: boolean;
  /** Reads the tempo from the open microphone while `headphones` is true. */
  listenForTempo: typeof listenForTempo;
  loadWorklet: (ctx: AudioContext) => Promise<void>;
  /** Rebuilds the base track (backing render or track decode) and its count-in. */
  prepare: typeof prepareBase;
  /** Source of the bytes of a track base. Default to the IndexedDB store, created on first use. */
  trackStore?: Pick<TrackStore, 'loadAudio'>;
  record: typeof recordOver;
  countPlayed: typeof countPlayedMs;
  /** Default to the IndexedDB stores, created on first use. */
  takeStore?: TakeStore;
  playSessionStore?: PlaySessionStore;
  /** Runs `fn` about every `ms`; returns the cancel function. */
  every: (fn: () => void, ms: number) => () => void;
  /** Calls `cb` when the page is hidden or closed; returns the unsubscribe function. */
  onPageHidden: (cb: () => void) => () => void;
  newId: () => string;
  now: () => Date;
}

const TICK_MS = 100;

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

export const defaultTakeDeps: Omit<TakeDeps, 'instrument' | 'base'> = {
  createContext: createAudioContext,
  openMic,
  listenForTempo,
  loadWorklet: loadRecorderWorklet,
  prepare: prepareBase,
  record: recordOver,
  countPlayed: countPlayedMs,
  every(fn, ms) {
    const id = setInterval(fn, ms);
    return () => clearInterval(id);
  },
  onPageHidden: defaultOnPageHidden,
  newId: () => crypto.randomUUID(),
  now: () => new Date(),
};

export function startTake(given: Pick<TakeDeps, 'instrument' | 'base'> & Partial<TakeDeps>): TakeSession {
  const d: TakeDeps = { ...defaultTakeDeps, ...given };
  let takeStore = d.takeStore;
  let playStore = d.playSessionStore;

  // Inside the tap, before any await.
  const ctx = d.createContext();
  void Promise.resolve(ctx.resume()).catch(() => {});
  const micPromise = d.openMic(ctx);
  micPromise.catch(() => {}); // surfaced in `run`; avoids an unhandled rejection meanwhile

  let state: TakeState = {
    phase: 'preparing',
    elapsedMs: 0,
    result: null,
    take: null,
    pcm: null,
    micError: null,
    playedMs: 0,
    tempo: NO_TEMPO,
  };
  const subscribers = new Set<(state: TakeState) => void>();
  const set = (over: Partial<TakeState>) => {
    state = { ...state, ...over };
    for (const cb of [...subscribers]) cb(state);
  };

  let endRequested = false;
  let recording: Recording | null = null;
  let mic: Mic | null = null;
  let tempoListening: TempoListening | null = null;
  let startedAt: Date | null = null;
  let cancelTick: (() => void) | null = null;
  const removePageListener = d.onPageHidden(() => requestEnd());
  const countInMs = countInMsOf(d.base);

  function release(): void {
    cancelTick?.();
    cancelTick = null;
    removePageListener();
    // The tempo listener taps the microphone: it goes first.
    tempoListening?.stop();
    tempoListening = null;
    try {
      mic?.stop();
    } catch {
      // Already released.
    }
    void ctx.close?.()?.catch?.(() => {});
  }

  /** The one end path: every trigger lands here. */
  function requestEnd(): void {
    if (endRequested) return;
    endRequested = true;
    if (recording) {
      cancelTick?.();
      cancelTick = null;
      set({ phase: 'finishing' });
      recording.stop();
    } else if (state.phase === 'preparing') {
      // Feedback at once; `run` sees the flag after its current await and releases.
      set({ phase: 'finishing' });
    }
  }

  async function complete(layer: RecordedLayer): Promise<void> {
    set({ phase: 'finishing' });
    // 1. Stop the mic (the recorder already stopped the worklet and the base).
    const started = startedAt ?? d.now();
    const sampleRate = ctx.sampleRate;
    release();

    // 3. The layer is built. A take shorter than the count-in is discarded.
    if (layer.durationMs < countInMs) {
      set({ phase: 'done', result: 'too-short' });
      return;
    }

    // 4. Minutes, saved independently of the take.
    let playedMs: number;
    try {
      playedMs = Math.min(await d.countPlayed(layer.samples, sampleRate), layer.durationMs);
    } catch {
      playedMs = 0;
    }
    if (playedMs > 0) {
      try {
        playStore ??= createIndexedDbPlaySessionStore();
        const ended = new Date(started.getTime() + layer.durationMs);
        await playStore.save({
          id: d.newId(),
          startedAt: started.toISOString(),
          endedAt: ended.toISOString(),
          day: dayKey(started),
          playedMs,
          totalMs: layer.durationMs,
          withBacking: true,
          instrument: d.instrument,
        });
      } catch {
        // The take is still worth keeping; the minutes just did not make the log.
      }
    }

    // 5. The take.
    const take: Take = {
      id: d.newId(),
      createdAt: started.toISOString(),
      day: dayKey(started),
      instrument: d.instrument,
      base: d.base,
      durationMs: layer.durationMs,
      sampleRate,
      alignMs: layer.alignMs,
    };
    const pcm = encodePcm([layer.samples]);
    set({ take, pcm, playedMs });
    try {
      takeStore ??= createIndexedDbTakeStore();
      await takeStore.save(take, pcm);
      set({ phase: 'done', result: 'saved' });
    } catch {
      set({ phase: 'done', result: 'save-failed' });
    }
  }

  async function run(): Promise<void> {
    try {
      mic = await micPromise;
    } catch (error) {
      const kind: MicErrorKind = error instanceof MicError ? error.kind : 'other';
      release();
      if (endRequested) {
        set({ phase: 'done', result: null });
        return;
      }
      set({ phase: 'mic-failed', micError: kind });
      return;
    }
    if (endRequested) {
      // Ended while the microphone was opening: let go of it before the render.
      release();
      set({ phase: 'done', result: null });
      return;
    }
    let rendered: PreparedBase;
    try {
      await Promise.resolve(ctx.resume());
      [rendered] = await Promise.all([
        d.prepare(d.base, { ctx, sampleRate: ctx.sampleRate, trackStore: d.trackStore }),
        d.loadWorklet(ctx),
      ]);
    } catch {
      release();
      // The microphone opened fine: the backing or the recorder could not be prepared.
      set(endRequested ? { phase: 'done', result: null } : { phase: 'prepare-failed' });
      return;
    }
    if (endRequested) {
      release();
      set({ phase: 'done', result: null });
      return;
    }

    recording = d.record({ ctx, mic, base: rendered.buffer });
    const active = recording;
    active.start();
    startedAt = d.now();
    set({ phase: 'count-in' });
    if (d.headphones) {
      // Only reads the open microphone; the recording and the minutes never see it.
      set({ tempo: { status: 'listening', bpm: null } });
      tempoListening = d.listenForTempo({
        ctx,
        source: mic.source,
        // A backing has a set tempo; someone else's track has none we know of.
        referenceBpm: d.base.kind === 'backing' ? d.base.bpm : null,
        onTempo: (bpm) => {
          if (bpm !== state.tempo.bpm) set({ tempo: { status: 'listening', bpm } });
        },
        onFailed: () => set({ tempo: { status: 'other', bpm: null } }),
      });
    }
    cancelTick = d.every(() => {
      const sinceStart = Math.max(0, (ctx.currentTime - active.t0) * 1000);
      if (sinceStart >= rendered.countInMs) {
        set({ phase: 'recording', elapsedMs: sinceStart - rendered.countInMs });
      }
    }, TICK_MS);
    // The base ending finishes the recording without a call to `stop`.
    const layer = await active.finished;
    endRequested = true;
    await complete(layer);
  }

  void run();

  return {
    state: () => state,
    subscribe(cb) {
      subscribers.add(cb);
      cb(state);
      return () => {
        subscribers.delete(cb);
      };
    },
    stop: requestEnd,
  };
}
