/** Shapes of the backing-track repertoire. The data lives in `pieces.ts` and `styles.ts`. */

/** The grid is eighth notes: every beat is two steps. */
export const STEPS_PER_BEAT = 2;

export type ChordQuality = 'maj' | 'min' | 'dom7';

/** One chord of a bar: major-scale degree 1-7, its quality and how many beats it lasts. */
export interface ChordSpan {
  degree: number;
  quality: ChordQuality;
  beats: number;
}

export interface Piece {
  id: string;
  title: string;
  /** Short origin note shown to the player, e.g. "melodia ludowa, domena publiczna". */
  origin: string;
  beatsPerBar: number;
  /** The progression, one list of chord spans per bar, looped forever. Spans of a bar sum to `beatsPerBar`. */
  bars: readonly (readonly ChordSpan[])[];
}

export type BassTone = 'root' | 'fifth' | 'octave';

/** A hit of one voice on one step of the bar. */
export interface Hit {
  /** 0-1; the loudness budget of the whole style is checked by the level test. */
  velocity: number;
  beats: number;
}

export interface BassHit extends Hit {
  tone: BassTone;
}

/** One slot per step of a bar (`beatsPerBar * STEPS_PER_BEAT`); `null` is silence. */
export type Pattern<T extends Hit> = readonly (T | null)[];

export interface Style {
  id: string;
  label: string;
  defaultBpm: number;
  /** Sustained chord under every chord span: keeps the output level continuous (see the level test). */
  pad: { velocity: number };
  bass: Pattern<BassHit>;
  /** Short hits of the whole chord. */
  comp: Pattern<Hit>;
  kick: Pattern<Hit>;
  hat: Pattern<Hit>;
}
