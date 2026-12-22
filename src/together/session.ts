/**
 * The Together session: plays one room's backing on the shared bar grid, with
 * no network and nothing saved. The microphone stays closed until the player
 * says the backing is in headphones or off; then it is open only to read the
 * tempo of the group.
 *
 * Order inside the tap (iOS): `startTogether` synchronously creates the one
 * audio context and calls `resume()`. Only when the context reports running
 * (or after a fallback timer) is the wall clock read, the next bar line picked
 * and mapped to an audio time, and the engine started, so the resume latency
 * is never inside the mapping. After that the engine runs on the audio clock
 * only; a stall jumps back onto the grid through `resync`.
 *
 * Together has no setters: style, tempo and key are the room's, and changing
 * one would take the phone off the grid. Every end (Stop, hidden page, engine
 * error) goes through one path.
 */
import { createBackingEngine, type BackingEngine, type EngineOptions } from '../graj/audio/engine.ts';
import type { BackingContext } from '../graj/audio/voices.ts';
import { chordAt, progressionSteps, stepsPerBar, type Settings } from '../graj/music/sequencer.ts';
import { DEFAULT_PIECE, PIECES, findStyle, type Piece } from '../graj/repertoire/index.ts';
import { audioTimeFor, barMs, MIN_LEAD_MS, nextBarLine, positionAt, systemClock, type Clock } from './grid.ts';
import type { RoomSettings } from './roomCode.ts';
import { MicError, openMic, type Mic } from '../spike-nuty/audio/mic.ts';
import { listenForTempo, NO_TEMPO, type BackingOutput, type LiveTempo, type TempoListening } from '../tempo/index.ts';

export interface TogetherState {
  phase: 'waiting' | 'playing' | 'ended';
  /** Milliseconds to the first bar line while waiting; `null` before it is known and after. */
  startsInMs: number | null;
  /** Chord sounding now on the shared grid (`null` while waiting). */
  chord: string | null;
  /** The next different chord of the loop (`null` while waiting). */
  nextChord: string | null;
  /** 0-based bar of the piece on the shared grid (`null` while waiting). */
  barInPiece: number | null;
  settings: RoomSettings;
  /** Where this phone's backing sounds, as the player said. */
  output: BackingOutput;
  /** The tempo heard in the room; read only when the backing is not on the speaker. */
  tempo: LiveTempo;
}

export interface TogetherSession {
  state(): TogetherState;
  /** Calls `cb` now and after every change; returns the unsubscribe function. */
  subscribe(cb: (state: TogetherState) => void): () => void;
  /** Call it inside the tap: anything but 'speaker' opens the microphone. */
  setOutput(output: BackingOutput): void;
  /** Ends the session. Idempotent. */
  stop(): void;
}

export interface TogetherDeps {
  room: RoomSettings;
  clock: Clock;
  createContext: () => AudioContext;
  createEngine: (ctx: BackingContext, initial: Settings, options: EngineOptions) => BackingEngine;
  openMic: typeof openMic;
  listenForTempo: typeof listenForTempo;
  /** Runs `fn` once after `ms`; returns the cancel function. */
  after: (fn: () => void, ms: number) => () => void;
  /** Runs `fn` about every `ms`; returns the cancel function. */
  every: (fn: () => void, ms: number) => () => void;
  /** Calls `cb` when the page is hidden or closed; returns the unsubscribe function. */
  onPageHidden: (cb: () => void) => () => void;
}

/** The engine starts after this long even if the context has not reported running. */
export const START_FALLBACK_MS = 2000;
/** The context is closed this long after Stop, so the stop ramp is not cut off. */
export const CLOSE_DELAY_MS = 150;
const DISPLAY_TICK_MS = 100;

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

export const defaultTogetherDeps: Omit<TogetherDeps, 'room'> = {
  clock: systemClock,
  createContext: () => new AudioContext(),
  createEngine: (ctx, initial, options) => createBackingEngine(ctx, initial, {}, options),
  openMic,
  listenForTempo,
  after(fn, ms) {
    const id = setTimeout(fn, ms);
    return () => clearTimeout(id);
  },
  every(fn, ms) {
    const id = setInterval(fn, ms);
    return () => clearInterval(id);
  },
  onPageHidden: defaultOnPageHidden,
};

/** Chord now, the next different chord and the bar, read off the shared grid at `epochMs`. */
function gridView(epochMs: number, room: RoomSettings, piece: Piece) {
  const position = positionAt(epochMs, room, piece);
  const perBar = stepsPerBar(piece);
  const fraction = (epochMs - position.barIndex * barMs(room, piece)) / barMs(room, piece);
  const step = position.step + Math.min(perBar - 1, Math.max(0, Math.floor(fraction * perBar)));
  const config = { piece, style: findStyle(room.styleId), key: room.key };
  const now = chordAt(config, step).name;
  let next = now;
  for (let ahead = 1; ahead <= progressionSteps(piece); ahead += 1) {
    const name = chordAt(config, step + ahead).name;
    if (name !== now) {
      next = name;
      break;
    }
  }
  return { chord: now, nextChord: next, barInPiece: position.barInPiece };
}

/**
 * Starts Together. Call it synchronously inside the tap: it creates and
 * resumes the one audio context before the first await.
 */
export function startTogether(given: Pick<TogetherDeps, 'room'> & Partial<TogetherDeps>): TogetherSession {
  const d: TogetherDeps = { ...defaultTogetherDeps, ...given };
  const room = d.room;
  const piece = PIECES.find((p) => p.id === room.pieceId) ?? DEFAULT_PIECE;

  const ctx = d.createContext();
  void Promise.resolve(ctx.resume()).then(
    () => begin(),
    () => {}, // refused: the fallback timer still starts the engine
  );

  let state: TogetherState = {
    phase: 'waiting',
    startsInMs: null,
    chord: null,
    nextChord: null,
    barInPiece: null,
    settings: { ...room },
    output: 'speaker',
    tempo: NO_TEMPO,
  };
  const subscribers = new Set<(state: TogetherState) => void>();
  let engine: BackingEngine | null = null;
  let targetEpochMs = 0;
  let began = false;
  let ended = false;
  const cleanups: (() => void)[] = [];

  const emit = () => {
    for (const cb of [...subscribers]) cb(state);
  };
  const update = (patch: Partial<TogetherState>) => {
    const next = { ...state, ...patch };
    const changed = (Object.keys(next) as (keyof TogetherState)[]).some((key) => next[key] !== state[key]);
    state = next;
    if (changed) emit();
  };

  // Bumped when the microphone is let go, so one that opens late is closed at once.
  let micRun = 0;
  let mic: Mic | null = null;
  let tempoListening: TempoListening | null = null;

  const closeMic = () => {
    micRun += 1;
    tempoListening?.stop();
    tempoListening = null;
    mic?.stop();
    mic = null;
  };

  const listen = async () => {
    const run = (micRun += 1);
    update({ tempo: { status: 'opening', bpm: null } });
    try {
      const opened = await d.openMic(ctx);
      if (run !== micRun) {
        opened.stop();
        return;
      }
      mic = opened;
      update({ tempo: { status: 'listening', bpm: null } });
      tempoListening = d.listenForTempo({
        ctx,
        source: opened.source,
        referenceBpm: room.bpm,
        onTempo: (bpm) => {
          if (bpm !== state.tempo.bpm) update({ tempo: { status: 'listening', bpm } });
        },
        onFailed: () => update({ tempo: { status: 'other', bpm: null } }),
      });
    } catch (error) {
      if (run === micRun) update({ tempo: { status: error instanceof MicError ? error.kind : 'other', bpm: null } });
    }
  };

  // The one path every end goes through.
  const end = () => {
    if (ended) return;
    ended = true;
    for (const cleanup of cleanups.splice(0)) cleanup();
    closeMic();
    engine?.stop();
    // Let the stop ramp finish before the context goes away.
    d.after(() => void ctx.close?.()?.catch?.(() => {}), CLOSE_DELAY_MS);
    update({ phase: 'ended', startsInMs: null });
  };

  const refresh = () => {
    if (ended) return;
    const now = d.clock.now();
    if (state.phase === 'waiting') {
      update({ startsInMs: Math.max(0, targetEpochMs - now) });
    } else {
      update(gridView(now, room, piece));
    }
  };

  function begin() {
    if (began || ended) return;
    began = true;
    try {
      const line = nextBarLine(d.clock.now(), room, piece, MIN_LEAD_MS);
      // One read of the wall clock, with the context running: the mapping to the audio clock.
      const mapped = audioTimeFor(ctx.currentTime, d.clock.now(), line.epochMs);
      targetEpochMs = line.epochMs;
      engine = d.createEngine(
        ctx as unknown as BackingContext,
        { styleId: room.styleId, bpm: room.bpm, key: room.key },
        {
          piece,
          startStep: line.step,
          startAtAudioTime: mapped,
          resync() {
            const now = d.clock.now();
            const again = nextBarLine(now, room, piece, MIN_LEAD_MS);
            return { audioTime: audioTimeFor(ctx.currentTime, now, again.epochMs), step: again.step };
          },
        },
      );
      engine.onSounding(() => {
        if (!ended) update({ phase: 'playing', startsInMs: null, ...gridView(d.clock.now(), room, piece) });
      });
      engine.setMuted(state.output === 'off');
      engine.start();
    } catch {
      end();
      return;
    }
    cleanups.push(d.every(refresh, DISPLAY_TICK_MS));
    refresh();
  }

  cleanups.push(d.after(begin, START_FALLBACK_MS));
  cleanups.push(d.onPageHidden(end));

  return {
    state: () => state,
    subscribe(cb) {
      subscribers.add(cb);
      cb(state);
      return () => {
        subscribers.delete(cb);
      };
    },
    setOutput(output) {
      if (ended || output === state.output) return;
      const wasListening = state.output !== 'speaker';
      engine?.setMuted(output === 'off');
      update({ output });
      if (output === 'speaker') closeMic();
      else if (!wasListening) void listen();
    },
    stop: end,
  };
}
