// Hand-built snapshots shared by the snapshot tests (not imported by the app).
import type { NoteSummary } from './noteCollector.ts';
import type { NotesPart, Snapshot, TempoPart } from './types.ts';

export const TEMPO: TempoPart = { mainBpm: 90, minBpm: 90, maxBpm: 90 };

export function described(over: Partial<Extract<NotesPart, { status: 'described' }>> = {}): NotesPart {
  return {
    status: 'described',
    noteCount: 40,
    pitchClasses: [
      { pc: 0, share: 0.3 },
      { pc: 4, share: 0.25 },
      { pc: 7, share: 0.2 },
      { pc: 2, share: 0.15 },
      { pc: 9, share: 0.1 },
    ],
    lowMidi: 60,
    highMidi: 76,
    scale: null,
    ...over,
  };
}

export function snapshot(over: Partial<Snapshot> = {}): Snapshot {
  return {
    v: 1,
    tempo: TEMPO,
    notes: { status: 'minutes-only' },
    change: null,
    suggestion: { id: 'other-style' },
    ...over,
  };
}

export function noteSummary(over: Partial<NoteSummary> = {}): NoteSummary {
  const pitchClassMs = new Array<number>(12).fill(0);
  [0, 2, 4, 5, 7, 9, 11].forEach((pc) => {
    pitchClassMs[pc] = 6000;
  });
  return {
    eventCount: 40,
    phraseCount: 6,
    notedMs: 42_000,
    pitchClassMs,
    lowMidi: 60,
    highMidi: 79,
    octaveSuspectEvents: 0,
    octaveSuspectFrames: 0,
    keptFrames: 2000,
    unstableEvents: 2,
    ...over,
  };
}
