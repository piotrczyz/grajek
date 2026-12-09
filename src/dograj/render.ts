/**
 * Renders the backing of a take offline, deterministically, with the same
 * sequencer and voices as Graj. The settings are fixed for the whole render:
 * a one-bar count-in of hat clicks, then whole passes of the piece.
 *
 * The notes are scheduled a couple of seconds ahead of the render position
 * (the context is suspended every `CHUNK_S` to add the next chunk) instead of
 * all at once: a graph with every note of 90 s already in it makes the offline
 * render slower than real time, a graph with only the nearby notes renders in
 * a few seconds. Voices disconnect themselves when they end, so the graph stays small.
 */
import { createBackingOutput, playEvent, type BackingContext } from '../graj/audio/voices.ts';
import { createSequencer, progressionSteps } from '../graj/music/sequencer.ts';
import { baseLengthMs, countInMs, passesFor, pieceOf, type BackingBase } from './take.ts';

export type OfflineLike = BackingContext & {
  startRendering(): Promise<AudioBuffer>;
  suspend(suspendTime: number): Promise<void>;
  resume(): Promise<void>;
};

export interface RenderDeps {
  sampleRate: number;
  createOfflineContext: (length: number, sampleRate: number) => OfflineLike;
}

export interface RenderedBacking {
  buffer: AudioBuffer;
  /** Where the count-in ends and the first pass starts, ms. */
  countInMs: number;
}

const CLICK_VELOCITY = 0.4;
const CLICK_ACCENT = 0.7;
/** The graph gets the notes of the next chunk every this many rendered seconds. */
export const CHUNK_S = 1;
/** How far past the render position notes are already scheduled. */
const AHEAD_S = 2;

export function defaultCreateOfflineContext(length: number, sampleRate: number): OfflineLike {
  return new OfflineAudioContext(1, length, sampleRate) as unknown as OfflineLike;
}

export async function renderBacking(
  base: BackingBase,
  deps: Partial<RenderDeps> & { sampleRate: number },
): Promise<RenderedBacking> {
  const createContext = deps.createOfflineContext ?? defaultCreateOfflineContext;
  const piece = pieceOf(base);
  const secondsPerBeat = 60 / base.bpm;
  const totalSeconds = baseLengthMs(base) / 1000;
  const ctx = createContext(Math.ceil(totalSeconds * deps.sampleRate), deps.sampleRate);
  const output = createBackingOutput(ctx);

  // The count-in bar: one click per beat, the first one accented.
  for (let beat = 0; beat < piece.beatsPerBar; beat += 1) {
    playEvent(
      ctx,
      output.input,
      {
        voice: 'hat',
        midi: null,
        offsetBeats: 0,
        durationBeats: 0.25,
        velocity: beat === 0 ? CLICK_ACCENT : CLICK_VELOCITY,
      },
      beat * secondsPerBeat,
      secondsPerBeat,
    );
  }

  const sequencer = createSequencer({ styleId: base.styleId, bpm: base.bpm, key: base.key }, piece);
  const steps = passesFor(piece, base.bpm) * progressionSteps(piece);
  let stepIndex = 0;
  let stepStart = countInMs(piece, base.bpm) / 1000;

  /** Schedules every step that starts before `until` seconds. */
  const scheduleUntil = (until: number) => {
    while (stepIndex < steps && stepStart < until) {
      const step = sequencer.next();
      for (const event of step.events) {
        playEvent(ctx, output.input, event, stepStart + event.offsetBeats * secondsPerBeat, secondsPerBeat);
      }
      stepStart += step.stepBeats * secondsPerBeat;
      stepIndex += 1;
    }
  };

  scheduleUntil(AHEAD_S);
  for (let at = CHUNK_S; at < totalSeconds; at += CHUNK_S) {
    void ctx
      .suspend(at)
      .then(() => {
        scheduleUntil(at + AHEAD_S);
        return ctx.resume();
      })
      .catch(() => {});
  }

  const buffer = await ctx.startRendering();
  return { buffer, countInMs: countInMs(piece, base.bpm) };
}
