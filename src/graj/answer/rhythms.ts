/**
 * One-bar rhythms for the answer game's phrases, as data. Each entry lists the
 * eighth-note steps of a 4/4 bar (0-7) where a note starts. Every rhythm has 3-5
 * onsets and at least one rest, so a phrase is never a note on every step.
 */
export const RHYTHMS: readonly (readonly number[])[] = [
  [0, 2, 4],
  [0, 3, 6],
  [0, 2, 5, 6],
  [0, 1, 4, 6],
  [0, 2, 3, 6],
  [1, 3, 4, 6],
  [0, 3, 4, 7],
  [0, 2, 4, 5, 6],
  [0, 1, 2, 4, 6],
  [0, 2, 3, 5, 6],
  [0, 4, 6],
  [0, 2, 6, 7],
];
