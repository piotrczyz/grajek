// The report shape of the weekly progress report: JSON-safe numbers and ids,
// no text. Polish wording is built from these facts at display time
// (`copy.ts`), so it can change, and a model could later rewrite the same
// numbers in words (ADR 0005), without touching anything stored.
import type { UsedPitchClass } from '../snapshot/types.ts';

export interface WeekChange {
  playedMsDelta: number;
  daysPlayedDelta: number;
  /** Main BPM of this week minus the week before; 0 when either side has none. */
  tempoDeltaBpm: number;
  /** Pitch classes used this week and not in the week before (both sides described). */
  newPitchClasses: number[];
}

export interface WeekSuggestion {
  id: 'closer-to-phone' | 'other-tempo' | 'other-style' | 'try-graj';
  /** The tempo to try, for `other-tempo`. */
  bpm?: number;
}

export type WeekNotes =
  | { status: 'described'; pitchClasses: UsedPitchClass[]; lowMidi: number; highMidi: number }
  | { status: 'uncertain' }
  | { status: 'none' };

export interface WeekReport {
  kind: 'week';
  /** `YYYY-MM-DD` of the Monday of the reported week. */
  weekStart: string;
  playedMs: number;
  daysPlayed: number;
  sessionCount: number;
  /** Distinct instruments of Graj sessions, in first-played order. */
  instruments: string[];
  tempo: { mainBpm: number; minBpm: number; maxBpm: number } | null;
  notes: WeekNotes;
  change: WeekChange | null;
  suggestion: WeekSuggestion;
}

/** No playing in the reported week, but some in the week before. */
export interface QuietReport {
  kind: 'quiet';
  weekStart: string;
}

export type WeeklyReport = WeekReport | QuietReport;
