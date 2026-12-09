// The F-01 counter over recorded samples: the same 20 ms hop, 2048-sample
// window, pitchy detector and level formula as the live listener
// (`listener.ts`), run from the first sample so the count-in bleed becomes the
// room floor, as in Graj. Chunked with yields so the UI stays responsive.
import { PitchDetector } from 'pitchy';
import { createPlayedCounter } from './counter.ts';

const WINDOW = 2048;
const HOP_MS = 20;
const SILENCE_DB = -100;

export interface CountRecordingOptions {
  /** Frames processed between yields to the event loop. */
  yieldEvery?: number;
  /** Test seam: replaces the pitchy detector. */
  createDetector?: (size: number) => { findPitch(input: Float32Array, sampleRate: number): [number, number] };
}

function levelDbOf(buffer: Float32Array): number {
  let sum = 0;
  for (let i = 0; i < buffer.length; i += 1) sum += buffer[i] * buffer[i];
  const rms = Math.sqrt(sum / buffer.length);
  return rms > 0 ? Math.max(SILENCE_DB, 20 * Math.log10(rms)) : SILENCE_DB;
}

const nextTurn = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

/** Played milliseconds heard in `samples` (mono, `sampleRate` Hz). */
export async function countPlayedMs(
  samples: Float32Array,
  sampleRate: number,
  options: CountRecordingOptions = {},
): Promise<number> {
  const yieldEvery = Math.max(1, options.yieldEvery ?? 50);
  const detector = options.createDetector
    ? options.createDetector(WINDOW)
    : PitchDetector.forFloat32Array(WINDOW);
  const counter = createPlayedCounter();
  const hop = Math.max(1, Math.round((sampleRate * HOP_MS) / 1000));

  let frames = 0;
  for (let end = WINDOW; end <= samples.length; end += hop) {
    const window = samples.subarray(end - WINDOW, end);
    const [hz, clarity] = detector.findPitch(window, sampleRate);
    counter.push({
      timeMs: (end / sampleRate) * 1000,
      hz: Number.isFinite(hz) && hz > 0 ? hz : null,
      clarity: Number.isFinite(clarity) ? clarity : 0,
      levelDb: levelDbOf(window),
    });
    frames += 1;
    if (frames % yieldEvery === 0) await nextTurn();
  }
  return counter.playedMs();
}
