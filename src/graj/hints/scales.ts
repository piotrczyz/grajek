import type { ChordQuality } from '../repertoire/types.ts';

/**
 * Per chord quality: the chord tones and the scale that fits over it, both as
 * semitone offsets from the chord root. "Extras" are scale notes that are not
 * chord tones. The Record is exhaustive, so a new quality fails the typecheck
 * until it gets a scale.
 */
export const SCALES: Record<ChordQuality, { tones: readonly number[]; scale: readonly number[] }> = {
  // Major chord: major pentatonic.
  maj: { tones: [0, 4, 7], scale: [0, 2, 4, 7, 9] },
  // Minor chord: minor pentatonic.
  min: { tones: [0, 3, 7], scale: [0, 3, 5, 7, 10] },
  // Dominant seventh: major pentatonic plus the flat seventh.
  dom7: { tones: [0, 4, 7, 10], scale: [0, 2, 4, 7, 9, 10] },
};

/** Scale notes that are not chord tones, as offsets from the root. */
export function extraOffsets(quality: ChordQuality): number[] {
  const { tones, scale } = SCALES[quality];
  return scale.filter((offset) => !tones.includes(offset));
}
