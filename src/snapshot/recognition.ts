// Every threshold of the snapshot's note recognition, in one place.
//
// All of these are guesses until test T2 (recognizing notes in free playing,
// context/discovery/tests/T2-...) has real recordings: retune them here and
// nowhere else.

/** Fewest kept note events for a session to be described. */
export const MIN_EVENTS = 12;
/** Fewest phrases (flushes with at least one kept event) for a session to be described. */
export const MIN_PHRASES = 3;
/** Smallest share of the played time that must be covered by recognised notes. */
export const MIN_NOTED_SHARE = 0.35;
/** Largest share of kept events (and of kept frames) that may look octave-confused. */
export const MAX_OCTAVE_SUSPECT_SHARE = 0.25;
/** An event counts as octave-suspect when more than this share of its frames is an octave away. */
export const OCTAVE_SUSPECT_EVENT_SHARE = 0.2;
/** Unstable events may be at most this share of all events (kept and dropped). */
export const MAX_UNSTABLE_SHARE = 0.5;
/** An event whose pitch wobbles more than this (standard deviation, cents) is dropped as unstable. */
export const MAX_PITCH_SPREAD_CENTS = 60;
/** A pitch class is "used" when it carries at least this share of the noted time. */
export const USED_PITCH_CLASS_SHARE = 0.03;
/** A scale is named only with at least this many used pitch classes. */
export const SCALE_MIN_PITCH_CLASSES = 5;
/** ... and when one major scale holds at least this share of the noted time. */
export const SCALE_MIN_FIT = 0.85;
/** ... and beats the runner-up scale by at least this much (share of the noted time). */
export const SCALE_MARGIN = 0.05;
/** A run of not-heard frames this long ends a phrase: the buffer is segmented and folded. */
export const FLUSH_GAP_MS = 500;
/** The frame buffer is folded after spanning this long, so memory stays bounded. */
export const MAX_BUFFER_MS = 30_000;
