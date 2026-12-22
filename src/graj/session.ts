/**
 * The Graj session: plays the backing track and, once it is audibly running,
 * counts the played minutes with the F-01 microphone listener.
 *
 * Order inside the tap (iOS needs both audio contexts created and resumed
 * inside the gesture): `startGraj` synchronously creates the backing context
 * and the listener context, resumes both and starts the engine. About half a
 * second later, after the engine reports its first sound (or a fallback timer
 * fires), the listener is started with its pre-made context, so the heard gate
 * takes the backing as the room. A refused or missing microphone never stops
 * the music.
 *
 * Every end (Stop, listener finished, page hidden, unmount) goes through one
 * path that stops the engine and the listener once and saves once. Before that
 * single save the after-playing snapshot is built from the session's facts; a
 * failure while building it never costs the minutes (the record is saved
 * without it).
 */
import {
  createIndexedDbPlaySessionStore,
  MicError,
  startListening,
  type FinishedSession,
  type Listening,
  type ListeningState,
  type PlaySession,
  type PlaySessionStore,
} from '../played-minutes/index.ts';
import {
  buildSnapshot,
  createNoteCollector,
  createTempoTrail,
  type NoteSummary,
  type PreviousSession,
  type Snapshot,
  type TempoPart,
} from '../snapshot/index.ts';
import { createBackingEngine, type BackingEngine, type Turn } from './audio/engine.ts';
import type { BackingContext } from './audio/voices.ts';
import { chordHint, type ChordHint } from './hints/index.ts';
import { clampKey, clampTempo } from './music/theory.ts';
import type { Settings } from './music/sequencer.ts';
import { DEFAULT_STYLE_ID, findStyle } from './repertoire/index.ts';
import { listenForTempo, NO_TEMPO, type BackingOutput, type LiveTempo, type TempoListening } from '../tempo/index.ts';

export type MicStatus = 'pending' | 'listening' | 'denied' | 'unavailable' | 'failed';
export type EndResult = 'saving' | 'saved' | 'save-failed' | 'no-playing';

export interface GrajState {
  phase: 'playing' | 'ended';
  /** Name of the chord sounding now (`null` before the first one). */
  chord: string | null;
  nextChord?: string;
  /** Notes that fit the chord, written for the instrument (`null` before the first chord). */
  hint: ChordHint | null;
  /** An instrument is heard right now. */
  heard: boolean;
  playedMs: number;
  elapsedMs: number;
  mic: MicStatus;
  /** The answer game: on or off, and whose turn the bar now sounding is. */
  game: { on: boolean; turn: Turn };
  /** Style, tempo and key as last requested (they sound from the next step or bar line). */
  settings: Settings;
  /** Where the backing sounds, as the player said. */
  output: BackingOutput;
  /** The tempo played; read only when the backing is not on the speaker. */
  tempo: LiveTempo;
  result: EndResult | null;
  /** The record that failed to save, for a retry. */
  failedRecord: PlaySession | null;
  /** The snapshot built at the end (`null` before it, when nothing was played, or when building failed). */
  snapshot: Snapshot | null;
}

export interface GrajSession {
  state(): GrajState;
  /** Calls `cb` now and after every change; returns the unsubscribe function. */
  subscribe(cb: (state: GrajState) => void): () => void;
  setStyle(styleId: string): void;
  setTempo(bpm: number): void;
  setKey(key: number): void;
  /** Where the backing sounds. 'off' silences it and ends the answer game, which needs it. */
  setOutput(output: BackingOutput): void;
  /** Turns the answer game on or off (from the next bar line). Does nothing after the end. */
  setGame(on: boolean): void;
  /** Ends the session. Idempotent. */
  stop(): void;
  /** Saves the record that failed to save once more. */
  retrySave(): void;
}

export interface GrajDeps {
  instrument: string;
  createContext: () => AudioContext;
  createEngine: (ctx: BackingContext, initial: Settings) => BackingEngine;
  startListening: typeof startListening;
  listenForTempo: typeof listenForTempo;
  /** Defaults to the IndexedDB store, created on first use. */
  store?: PlaySessionStore;
  /** Runs `fn` once after `ms`; returns the cancel function. */
  after: (fn: () => void, ms: number) => () => void;
  /** Calls `cb` when the page is hidden or closed; returns the unsubscribe function. */
  onPageHidden: (cb: () => void) => () => void;
  newId: () => string;
  /** Milliseconds clock for the tempo trail; defaults to `Date.now`. */
  now?: () => number;
}

/** The listener starts after this long even if the engine has not reported a first sound (a suspended context). */
export const LISTENER_FALLBACK_MS = 1500;
/** The backing context is closed this long after Stop, so the stop ramp is not cut off. */
export const CLOSE_DELAY_MS = 150;
/** The backing is back at full level on the speaker by then, and the minutes counter learns the room again. */
export const RELEARN_DELAY_MS = 300;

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

export const defaultGrajDeps: Omit<GrajDeps, 'instrument'> = {
  createContext: () => new AudioContext(),
  createEngine: (ctx, initial) => createBackingEngine(ctx, initial),
  startListening,
  listenForTempo,
  after(fn, ms) {
    const id = setTimeout(fn, ms);
    return () => clearTimeout(id);
  },
  onPageHidden: defaultOnPageHidden,
  newId: () => crypto.randomUUID(),
};

export function initialSettings(): Settings {
  return { styleId: DEFAULT_STYLE_ID, bpm: findStyle(DEFAULT_STYLE_ID).defaultBpm, key: 0 };
}

/**
 * Starts Graj. Call it synchronously inside the tap: it creates and resumes
 * both audio contexts and starts the backing before the first await.
 */
export function startGraj(given: Pick<GrajDeps, 'instrument'> & Partial<GrajDeps>): GrajSession {
  const d: GrajDeps = { ...defaultGrajDeps, ...given };
  let store = d.store;

  const backingCtx = d.createContext();
  const listenerCtx = d.createContext();
  const now = d.now ?? (() => Date.now());
  for (const ctx of [backingCtx, listenerCtx]) void Promise.resolve(ctx.resume()).catch(() => {});

  const engine = d.createEngine(backingCtx as unknown as BackingContext, initialSettings());
  engine.start();

  let state: GrajState = {
    phase: 'playing',
    chord: null,
    hint: null,
    heard: false,
    playedMs: 0,
    elapsedMs: 0,
    mic: 'pending',
    settings: engine.settings(),
    game: { on: false, turn: null },
    output: 'speaker',
    tempo: NO_TEMPO,
    result: null,
    failedRecord: null,
    snapshot: null,
  };
  const tempoTrail = createTempoTrail(now(), state.settings.bpm);
  const noteCollector = createNoteCollector();
  const subscribers = new Set<(state: GrajState) => void>();
  let listening: Listening | null = null;
  let listenerStarted = false;
  let micSource: AudioNode | null = null;
  let tempoListening: TempoListening | null = null;
  let ended = false;
  let collectorFailed = false;
  let liveKey = '';
  const cleanups: (() => void)[] = [];

  const emit = () => {
    for (const cb of [...subscribers]) cb(state);
  };
  const update = (patch: Partial<GrajState>) => {
    state = { ...state, ...patch };
    emit();
  };

  cleanups.push(engine.onChord((chord) => update({ chord: chord.name, nextChord: chord.nextName, hint: chordHint(chord, d.instrument) })));

  cleanups.push(
    engine.onTurn((turn) => {
      if (state.game.on && state.game.turn !== turn) update({ game: { on: true, turn } });
    }),
  );

  // The tempo listener runs only while the microphone cannot hear the backing.
  const syncTempo = () => {
    const wanted = !ended && micSource !== null && state.output !== 'speaker';
    if (!wanted) {
      tempoListening?.stop();
      tempoListening = null;
    } else if (!tempoListening && micSource) {
      update({ tempo: { status: 'listening', bpm: null } });
      tempoListening = d.listenForTempo({
        ctx: listenerCtx,
        source: micSource,
        referenceBpm: state.settings.bpm,
        onTempo: (bpm) => {
          if (bpm !== state.tempo.bpm) update({ tempo: { status: 'listening', bpm } });
        },
        onFailed: () => update({ tempo: { status: 'other', bpm: null } }),
      });
    }
  };

  const setGame = (on: boolean) => {
    if (ended || on === state.game.on) return;
    if (on && state.output === 'off') return;
    engine.setGame(on);
    update({ game: { on, turn: null } });
  };

  const persist = (record: PlaySession) => {
    store ??= createIndexedDbPlaySessionStore();
    store.save(record).then(
      () => update({ result: 'saved', failedRecord: null }),
      () => update({ result: 'save-failed', failedRecord: record }),
    );
  };

  // The previous snapshot of this instrument is looked up when the session
  // starts, so the save at the end never waits on IndexedDB (a hidden page may
  // be frozen before a read finishes). What has not settled by then is skipped.
  let previous: PreviousSession | null = null;
  try {
    store ??= createIndexedDbPlaySessionStore();
    void Promise.resolve(store.previousSnapshotSession(d.instrument, new Date(now()).toISOString())).then(
      (found) => {
        if (found?.snapshot) {
          previous = { startedAt: found.startedAt, playedMs: found.playedMs, snapshot: found.snapshot };
        }
      },
      () => {},
    );
  } catch {
    // No comparison.
  }

  // Builds the snapshot from what is known now and saves the record once. Any
  // failure before the save degrades the snapshot, never the minutes.
  const buildAndSave = (record: PlaySession, tempo: TempoPart) => {
    let noteSummary: NoteSummary | null = null;
    if (!collectorFailed) {
      try {
        noteSummary = noteCollector.finish();
      } catch {
        noteSummary = null;
      }
    }
    try {
      const snapshot = buildSnapshot({
        instrument: d.instrument,
        playedMs: record.playedMs,
        startedAt: record.startedAt,
        tempo,
        noteSummary,
        previous,
      });
      record = { ...record, snapshot };
      update({ snapshot });
    } catch {
      // Saved without a snapshot.
    }
    persist(record);
  };

  // The one path every end goes through.
  const end = (fromListener?: FinishedSession) => {
    if (ended) return;
    ended = true;
    const endMs = now();
    for (const cleanup of cleanups.splice(0)) cleanup();
    syncTempo();
    engine.stop();
    // Let the stop ramp finish before the context goes away.
    d.after(() => void backingCtx.close?.()?.catch?.(() => {}), CLOSE_DELAY_MS);

    let finished: FinishedSession | null = fromListener ?? null;
    if (listening) finished = listening.stop();
    else if (!listenerStarted) void listenerCtx.close?.()?.catch?.(() => {});

    if (!finished || finished.playedMs <= 0) {
      update({ phase: 'ended', heard: false, result: 'no-playing' });
      return;
    }
    update({
      phase: 'ended',
      heard: false,
      playedMs: finished.playedMs,
      elapsedMs: finished.totalMs,
      result: 'saving',
    });
    const record: PlaySession = { id: d.newId(), ...finished, withBacking: true, instrument: d.instrument };
    buildAndSave(record, tempoTrail.summary(endMs));
  };

  const onListening = (live: ListeningState) => {
    if (ended) return;
    if (live.finished) {
      end(live.finished);
      return;
    }
    // Re-render only when the shown text changes (about once a second).
    const key = `${live.playing}|${Math.floor(live.playedMs / 1000)}|${Math.floor(live.elapsedMs / 1000)}`;
    if (key === liveKey) return;
    liveKey = key;
    update({ heard: live.playing, playedMs: live.playedMs, elapsedMs: live.elapsedMs });
  };

  const beginListening = () => {
    if (listenerStarted || ended) return;
    listenerStarted = true;
    d.startListening({
      createContext: () => listenerCtx as AudioContext,
      onMic: (source) => {
        micSource = source;
        syncTempo();
      },
      onFrame: (frame, heard) => {
        // A throw in the snapshot path must never reach the minutes listener.
        if (collectorFailed) return;
        try {
          noteCollector.push(frame, heard);
        } catch {
          collectorFailed = true;
        }
      },
    }).then(
      (started) => {
        if (ended) {
          started.stop();
          return;
        }
        listening = started;
        update({ mic: 'listening' });
        cleanups.push(started.subscribe(onListening));
      },
      (error: unknown) => {
        if (ended) return;
        const kind = error instanceof MicError ? error.kind : 'other';
        update({
          mic: kind === 'denied' ? 'denied' : kind === 'unavailable' ? 'unavailable' : 'failed',
          tempo: { status: kind, bpm: null },
        });
      },
    );
  };

  engine.onSounding(beginListening);
  cleanups.push(d.after(beginListening, LISTENER_FALLBACK_MS));
  cleanups.push(d.onPageHidden(() => end()));

  return {
    state: () => state,
    subscribe(cb) {
      subscribers.add(cb);
      cb(state);
      return () => {
        subscribers.delete(cb);
      };
    },
    setStyle(styleId) {
      engine.setStyle(styleId);
      update({ settings: engine.settings() });
    },
    setTempo(bpm) {
      engine.setTempo(clampTempo(bpm));
      tempoTrail.change(engine.settings().bpm, now());
      update({ settings: engine.settings() });
      tempoListening?.setReference(state.settings.bpm);
    },
    setKey(key) {
      engine.setKey(clampKey(key));
      update({ settings: engine.settings() });
    },
    setGame,
    setOutput(output) {
      if (ended || output === state.output) return;
      if (output === 'off') setGame(false);
      engine.setMuted(output === 'off');
      update({ output });
      syncTempo();
      if (output === 'speaker') {
        // Otherwise the returning backing would count as playing.
        d.after(() => {
          if (!ended && state.output === 'speaker') listening?.relearnRoom();
        }, RELEARN_DELAY_MS);
      }
    },
    stop: () => end(),
    retrySave() {
      if (state.failedRecord) {
        const record = state.failedRecord;
        update({ result: 'saving', failedRecord: null });
        persist(record);
      }
    },
  };
}
