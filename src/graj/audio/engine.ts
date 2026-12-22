/**
 * The backing engine: a lookahead scheduler that plays the pure sequencer's
 * events with Web Audio. It owns no context (the session creates, resumes and
 * closes it) and no timer (injected), so tests drive it with fakes.
 *
 * Level discipline (the microphone counter hears the speaker): the master gain
 * moves only on `setMuted()` and `stop()`; style, key and
 * tempo changes never restart or silence anything, and style and key only
 * take effect on the next bar line (tempo from the next step).
 *
 * `start()` is synchronous: the first step is scheduled at `currentTime +
 * 0.05` without awaiting `resume()`, so the first sound is gated only by the
 * browser. Time-critical code reads `ctx.currentTime`, never the wall clock.
 */
import { createSequencer, nextChordName, type ChordInfo, type Settings, type StepResult } from '../music/sequencer.ts';
import { DEFAULT_PIECE, findStyle, type Piece } from '../repertoire/index.ts';
import { createBackingOutput, MASTER_GAIN, playEvent, type BackingContext } from './voices.ts';

const TICK_MS = 25;
const LOOKAHEAD_S = 0.12;
const FIRST_EVENT_DELAY_S = 0.05;
/** When the scheduler is further behind than this (a throttled tab), it skips ahead instead of flooding. */
const MAX_LAG_S = 0.5;
const STOP_RAMP_S = 0.04;
/** How long turning the sound off or on takes, s. */
export const MUTE_RAMP_S = 0.04;

export type Turn = StepResult['turn'];
type ChordUpdate = ChordInfo & { nextName?: string };

export interface EngineDeps {
  /** Runs `fn` about every `ms`; returns the cancel function. */
  every: (fn: () => void, ms: number) => () => void;
}

const defaultDeps: EngineDeps = {
  every(fn, ms) {
    const id = setInterval(fn, ms);
    return () => clearInterval(id);
  },
};

/**
 * Optional capabilities used only by Together (a shared bar grid). With none
 * of them the engine behaves as in Graj.
 */
export interface EngineOptions {
  piece?: Piece;
  /** First step to play (a bar line); default 0. */
  startStep?: number;
  /** Audio-clock time of the first step; default `currentTime + 0.05`. */
  startAtAudioTime?: number;
  /**
   * Called instead of skipping ahead when the scheduler falls more than
   * `MAX_LAG_S` behind: returns the next bar line `{ audioTime, step }` on the
   * shared grid, and the engine continues there.
   */
  resync?: () => { audioTime: number; step: number };
}

export interface BackingEngine {
  /** Synchronous; starts the scheduler and schedules the first notes. */
  start(): void;
  /** Idempotent. Ends the sound with a short ramp; the context stays open. */
  stop(): void;
  /** Applies from the next bar line. */
  setStyle(styleId: string): void;
  /** Applies from the next step. */
  setTempo(bpm: number): void;
  /** Applies from the next bar line. */
  setKey(key: number): void;
  /** Silences the backing or brings it back; the chords and the clock go on. */
  setMuted(muted: boolean): void;
  /** Answer game on or off; applies from the next bar line. */
  setGame(on: boolean): void;
  /** Calls `cb` with the game turn whenever it changes (and now, once started). Returns the unsubscribe function. */
  onTurn(cb: (turn: Turn) => void): () => void;
  /** Calls `cb` with the chord whenever it changes (and now, once started). Returns the unsubscribe function. */
  onChord(cb: (chord: ChordUpdate) => void): () => void;
  /** Calls `cb` once, when the context clock has reached the first scheduled sound. */
  onSounding(cb: () => void): void;
  /** The settings that will apply once pending changes are adopted. */
  settings(): Settings;
}

export function createBackingEngine(
  ctx: BackingContext,
  initial: Settings,
  deps: Partial<EngineDeps> = {},
  options: EngineOptions = {},
): BackingEngine {
  const d: EngineDeps = { ...defaultDeps, ...deps };
  const sequencer = createSequencer(initial, options.piece, undefined, options.startStep ?? 0);
  const chordListeners = new Set<(chord: ChordUpdate) => void>();
  const turnListeners = new Set<(turn: Turn) => void>();
  let lastTurn: Turn = null;
  let turnStale = false;
  let soundingListeners: (() => void)[] = [];
  let output: ReturnType<typeof createBackingOutput> | null = null;
  let cancelTimer: (() => void) | null = null;
  let started = false;
  let stopped = false;
  let muted = false;
  let nextTime = 0;
  let firstSoundTime: number | null = null;
  let lastChord: ChordUpdate | null = null;
  const piece = options.piece ?? DEFAULT_PIECE;

  const rampTo = (level: number, seconds: number) => {
    if (!output) return;
    const gain = output.master.gain;
    const now = ctx.currentTime;
    gain.cancelScheduledValues(now);
    gain.setValueAtTime(gain.value, now);
    gain.linearRampToValueAtTime(level, now + seconds);
  };

  const tick = () => {
    if (stopped || !output) return;
    const now = ctx.currentTime;
    if (nextTime < now - MAX_LAG_S) {
      if (options.resync) {
        const line = options.resync();
        nextTime = line.audioTime;
        sequencer.seek(line.step);
      } else {
        nextTime = now + FIRST_EVENT_DELAY_S;
      }
    }
    while (nextTime < now + LOOKAHEAD_S) {
      const step = sequencer.next();
      const secondsPerBeat = 60 / step.settings.bpm;
      for (const event of step.events) {
        playEvent(ctx, output.input, event, nextTime + event.offsetBeats * secondsPerBeat, secondsPerBeat);
      }
      if (!lastChord || lastChord.name !== step.chord.name) {
        const config = { piece, style: findStyle(step.settings.styleId), key: step.settings.key };
        const chord = { ...step.chord, nextName: nextChordName(config, step.step, step.chord) };
        lastChord = chord;
        for (const cb of [...chordListeners]) cb(chord);
      }
      if (turnStale || step.turn !== lastTurn) {
        turnStale = false;
        lastTurn = step.turn;
        for (const cb of [...turnListeners]) cb(step.turn);
      }
      nextTime += step.stepBeats * secondsPerBeat;
    }
    if (firstSoundTime !== null && soundingListeners.length > 0 && now >= firstSoundTime) {
      const ready = soundingListeners;
      soundingListeners = [];
      for (const cb of ready) cb();
    }
  };

  return {
    start() {
      if (started || stopped) return;
      started = true;
      output = createBackingOutput(ctx);
      if (muted) output.master.gain.value = 0;
      nextTime = options.startAtAudioTime ?? ctx.currentTime + FIRST_EVENT_DELAY_S;
      firstSoundTime = nextTime;
      tick();
      cancelTimer = d.every(tick, TICK_MS);
    },
    stop() {
      if (stopped) return;
      stopped = true;
      cancelTimer?.();
      cancelTimer = null;
      soundingListeners = [];
      rampTo(0, STOP_RAMP_S);
    },
    setMuted(next) {
      if (stopped || next === muted) return;
      muted = next;
      rampTo(muted ? 0 : MASTER_GAIN, MUTE_RAMP_S);
    },
    setStyle: (styleId) => sequencer.setStyle(styleId),
    setTempo: (bpm) => sequencer.setTempo(bpm),
    setKey: (key) => sequencer.setKey(key),
    setGame(on) {
      // The sequencer adopts the flag at the bar line; the next step reports its turn again.
      turnStale = true;
      sequencer.setGame(on);
    },
    onTurn(cb) {
      turnListeners.add(cb);
      if (started) cb(lastTurn);
      return () => {
        turnListeners.delete(cb);
      };
    },
    onChord(cb) {
      chordListeners.add(cb);
      if (lastChord) cb(lastChord);
      return () => {
        chordListeners.delete(cb);
      };
    },
    onSounding(cb) {
      if (stopped) return;
      if (firstSoundTime !== null && ctx.currentTime >= firstSoundTime) cb();
      else soundingListeners.push(cb);
    },
    settings: () => sequencer.pending(),
  };
}
