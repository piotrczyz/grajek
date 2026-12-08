/**
 * Renders the backing of a take offline, deterministically, with the same
 * sequencer and voices as Graj. The settings are fixed for the whole render:
 * a one-bar count-in of hat clicks, then whole passes of the piece.
 */
import { createBackingOutput, playEvent, type BackingContext } from '../graj/audio/voices.ts';
import { createSequencer, progressionSteps } from '../graj/music/sequencer.ts';
import { baseLengthMs, countInMs, passesFor, pieceOf, type BackingBase } from './take.ts';

export type OfflineLike = BackingContext & { startRendering(): Promise<AudioBuffer> };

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
  const length = Math.ceil((baseLengthMs(base) / 1000) * deps.sampleRate);
  const ctx = createContext(length, deps.sampleRate);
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

  const startSeconds = countInMs(piece, base.bpm) / 1000;
  const sequencer = createSequencer({ styleId: base.styleId, bpm: base.bpm, key: base.key }, piece);
  const steps = passesFor(piece, base.bpm) * progressionSteps(piece);
  let stepStart = startSeconds;
  for (let i = 0; i < steps; i += 1) {
    const step = sequencer.next();
    for (const event of step.events) {
      playEvent(ctx, output.input, event, stepStart + event.offsetBeats * secondsPerBeat, secondsPerBeat);
    }
    stepStart += step.stepBeats * secondsPerBeat;
  }

  const buffer = await ctx.startRendering();
  return { buffer, countInMs: countInMs(piece, base.bpm) };
}
