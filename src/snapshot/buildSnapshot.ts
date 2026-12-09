import { compareWithPrevious, type PreviousSession } from './change.ts';
import { describeNotes } from './describeNotes.ts';
import { describesNotes } from './instruments.ts';
import type { NoteSummary } from './noteCollector.ts';
import { pickSuggestion } from './suggestion.ts';
import type { NotesPart, Snapshot, TempoPart } from './types.ts';

export interface SnapshotInput {
  instrument: string;
  playedMs: number;
  startedAt: string;
  tempo: TempoPart;
  noteSummary: NoteSummary | null;
  previous: PreviousSession | null;
}

/** One function from a session's facts to its stored snapshot. */
export function buildSnapshot(input: SnapshotInput): Snapshot {
  const { instrument, playedMs, startedAt, tempo, noteSummary, previous } = input;
  const notes: NotesPart =
    !describesNotes(instrument) || noteSummary === null
      ? { status: 'minutes-only' }
      : describeNotes(noteSummary, playedMs);
  return {
    v: 1,
    tempo,
    notes,
    change: compareWithPrevious({ playedMs, tempo, notes, startedAt }, previous),
    suggestion: pickSuggestion({
      playedMs,
      notes,
      tempo,
      previousTempoMainBpm: previous ? previous.snapshot.tempo.mainBpm : null,
    }),
  };
}
