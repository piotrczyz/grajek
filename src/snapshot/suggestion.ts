import { MAX_BPM, MIN_BPM } from '../graj/music/theory.ts';
import { scaleNotes } from './scale.ts';
import type { NotesPart, Suggestion, TempoPart } from './types.ts';

/** A session shorter than this gets the invitation to play longer. */
export const SHORT_SESSION_MS = 2 * 60_000;
const TEMPO_STEP = 10;

export interface SuggestionInput {
  playedMs: number;
  notes: NotesPart;
  tempo: TempoPart;
  previousTempoMainBpm: number | null;
}

/**
 * The one suggestion, first matching rule wins. All are invitations: none
 * names a right or wrong.
 */
export function pickSuggestion(input: SuggestionInput): Suggestion {
  const { notes, tempo } = input;
  if (notes.status === 'uncertain') return { id: 'closer-to-phone' };
  if (input.playedMs < SHORT_SESSION_MS) return { id: 'play-longer' };

  if (notes.status === 'described' && notes.scale) {
    const used = new Set(notes.pitchClasses.map((entry) => entry.pc));
    const unused = scaleNotes(notes.scale.tonic).find((pc) => !used.has(pc));
    if (unused !== undefined) return { id: 'add-scale-note', pc: unused };
  }

  if (input.previousTempoMainBpm !== null && input.previousTempoMainBpm === tempo.mainBpm) {
    const bpm = tempo.mainBpm + TEMPO_STEP <= MAX_BPM ? tempo.mainBpm + TEMPO_STEP : Math.max(MIN_BPM, tempo.mainBpm - TEMPO_STEP);
    return { id: 'other-tempo', bpm };
  }
  return { id: 'other-style' };
}
