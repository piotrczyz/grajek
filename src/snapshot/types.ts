// The stored shape of a snapshot (the `snapshot` field of a play session).
// JSON-safe numbers and ids only: no text. Polish wording is built from these
// facts at display time (`copy.ts`), so it can change, and a model could later
// rewrite the same numbers in words (ADR 0005), without touching stored data.

export interface TempoPart {
  /** The backing BPM that had the most time. */
  mainBpm: number;
  /** Lowest and highest BPM held for at least five seconds (the main one at least). */
  minBpm: number;
  maxBpm: number;
}

export type UncertainReason = 'too-few-notes' | 'unclear-signal';

export interface UsedPitchClass {
  /** Pitch class at sounding pitch, C = 0. */
  pc: number;
  /** Share of the noted time, rounded to 0.01. */
  share: number;
}

export interface NamedScale {
  /** Tonic pitch class of the major scale, C = 0 (the relative minor shares its notes). */
  tonic: number;
  /** Share of the noted time inside the scale, rounded to 0.01. */
  fit: number;
}

export type NotesPart =
  | {
      status: 'described';
      noteCount: number;
      pitchClasses: UsedPitchClass[];
      lowMidi: number;
      highMidi: number;
      scale: NamedScale | null;
    }
  | { status: 'uncertain'; reason: UncertainReason }
  | { status: 'minutes-only' };

export interface Change {
  /** `startedAt` of the previous snapshot session this one is compared with. */
  sinceStartedAt: string;
  playedMsDelta: number;
  tempoDeltaBpm: number;
  /** Pitch classes used now and not used before (both sides described). */
  newPitchClasses: number[];
  /** Change of the highest-lowest span in semitones (both sides described). */
  rangeDeltaSemitones: number | null;
}

export type SuggestionId =
  | 'closer-to-phone'
  | 'play-longer'
  | 'add-scale-note'
  | 'other-tempo'
  | 'other-style';

export interface Suggestion {
  id: SuggestionId;
  /** The scale note to try, for `add-scale-note`. */
  pc?: number;
  /** The tempo to try, for `other-tempo`. */
  bpm?: number;
}

export interface Snapshot {
  v: 1;
  tempo: TempoPart;
  notes: NotesPart;
  change: Change | null;
  suggestion: Suggestion;
}
