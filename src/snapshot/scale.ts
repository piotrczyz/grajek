import {
  SCALE_MARGIN,
  SCALE_MIN_FIT,
  SCALE_MIN_PITCH_CLASSES,
  USED_PITCH_CLASS_SHARE,
} from './recognition.ts';
import type { NamedScale } from './types.ts';

const MAJOR_SCALE = [0, 2, 4, 5, 7, 9, 11];

/** Pitch classes of the major scale on `tonic` (the relative minor shares them). */
export function scaleNotes(tonic: number): number[] {
  return MAJOR_SCALE.map((step) => (tonic + step) % 12);
}

/**
 * The one major scale that clearly holds the playing, or null. Named only with
 * enough used pitch classes, a high fit and a margin over the runner-up, so a
 * pentatonic run (which fits several scales equally) or a chromatic one names
 * nothing.
 */
export function bestScale(pitchClassMs: readonly number[]): NamedScale | null {
  if (pitchClassMs.length !== 12) return null;
  const total = pitchClassMs.reduce((sum, ms) => sum + ms, 0);
  if (!(total > 0)) return null;

  const used = pitchClassMs.filter((ms) => ms / total >= USED_PITCH_CLASS_SHARE).length;
  if (used < SCALE_MIN_PITCH_CLASSES) return null;

  const fits = Array.from({ length: 12 }, (_, tonic) => ({
    tonic,
    fit: scaleNotes(tonic).reduce((sum, pc) => sum + pitchClassMs[pc], 0) / total,
  })).sort((a, b) => b.fit - a.fit || a.tonic - b.tonic);

  const [best, runnerUp] = fits;
  if (best.fit < SCALE_MIN_FIT) return null;
  // Float noise must not turn a margin of exactly SCALE_MARGIN into a miss.
  if (best.fit - runnerUp.fit < SCALE_MARGIN - 1e-9) return null;
  return { tonic: best.tonic, fit: Math.round(best.fit * 100) / 100 };
}
