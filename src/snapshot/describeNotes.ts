import type { NoteSummary } from './noteCollector.ts';
import {
  MAX_OCTAVE_SUSPECT_SHARE,
  MAX_UNSTABLE_SHARE,
  MIN_EVENTS,
  MIN_NOTED_SHARE,
  MIN_PHRASES,
  USED_PITCH_CLASS_SHARE,
} from './recognition.ts';
import { bestScale } from './scale.ts';
import type { NotesPart } from './types.ts';

/**
 * Described or uncertain, never `minutes-only` (that is decided by the
 * instrument). Uncertainty is the program's limit, not the player's fault.
 */
export function describeNotes(summary: NoteSummary, playedMs: number): NotesPart {
  if (summary.eventCount < MIN_EVENTS || summary.phraseCount < MIN_PHRASES) {
    return { status: 'uncertain', reason: 'too-few-notes' };
  }

  const notedShare = playedMs > 0 ? summary.notedMs / playedMs : 0;
  const octaveEvents = summary.octaveSuspectEvents / summary.eventCount;
  const octaveFrames = summary.keptFrames > 0 ? summary.octaveSuspectFrames / summary.keptFrames : 0;
  const allEvents = summary.eventCount + summary.unstableEvents;
  if (
    notedShare < MIN_NOTED_SHARE ||
    octaveEvents > MAX_OCTAVE_SUSPECT_SHARE ||
    octaveFrames > MAX_OCTAVE_SUSPECT_SHARE ||
    summary.unstableEvents / allEvents > MAX_UNSTABLE_SHARE
  ) {
    return { status: 'uncertain', reason: 'unclear-signal' };
  }

  const pitchClasses = summary.pitchClassMs
    .map((ms, pc) => ({ pc, ms, share: ms / summary.notedMs }))
    .filter((entry) => entry.share >= USED_PITCH_CLASS_SHARE)
    .sort((a, b) => b.share - a.share || a.pc - b.pc)
    .map((entry) => ({ pc: entry.pc, share: Math.round(entry.share * 100) / 100 }));

  return {
    status: 'described',
    noteCount: summary.eventCount,
    pitchClasses,
    lowMidi: summary.lowMidi ?? 0,
    highMidi: summary.highMidi ?? 0,
    scale: bestScale(summary.pitchClassMs),
  };
}
