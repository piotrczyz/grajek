import type { Change, NotesPart, Snapshot, TempoPart } from './types.ts';

export interface CurrentFacts {
  playedMs: number;
  tempo: TempoPart;
  notes: NotesPart;
  startedAt: string;
}

export interface PreviousSession {
  startedAt: string;
  playedMs: number;
  snapshot: Snapshot;
}

/** Facts about what differs from the previous snapshot of the same instrument; null without one. */
export function compareWithPrevious(current: CurrentFacts, previous: PreviousSession | null): Change | null {
  if (!previous) return null;
  let newPitchClasses: number[] = [];
  let rangeDeltaSemitones: number | null = null;
  const before = previous.snapshot.notes;
  const now = current.notes;
  if (before.status === 'described' && now.status === 'described') {
    const used = new Set(before.pitchClasses.map((entry) => entry.pc));
    newPitchClasses = now.pitchClasses.map((entry) => entry.pc).filter((pc) => !used.has(pc));
    rangeDeltaSemitones = now.highMidi - now.lowMidi - (before.highMidi - before.lowMidi);
  }
  return {
    sinceStartedAt: previous.startedAt,
    playedMsDelta: current.playedMs - previous.playedMs,
    tempoDeltaBpm: current.tempo.mainBpm - previous.snapshot.tempo.mainBpm,
    newPitchClasses,
    rangeDeltaSemitones,
  };
}
