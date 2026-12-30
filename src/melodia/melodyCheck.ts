// The decisions of "Sprawdź melodię" in one testable place: which melodies are
// offered, how an instrument maps to the written pitch, and how a recording is
// described in words (never as a percent score; ADR 0002, 0003).
import { orderInstruments, type InstrumentChoice } from '../graj/instruments.ts';
import { MELODIES, type GradedRecording, type Instrument, type Melody, type NoteEvent, type PitchFrame } from '../spike-nuty/logic/index.ts';
import { noteRows, summarize } from '../spike-nuty/results.ts';
import { attemptDetails, type AttemptEnd } from '../spike-nuty/telemetry/record.ts';
import * as copy from './copy.ts';

const MELODY_IDS = ['wlazl-kotek', 'panie-janie'];

/** The two public-domain melodies on offer, in this order (the low-register exercise is not). */
export const CHECK_MELODIES: Melody[] = MELODY_IDS.map((id) => {
  const melody = MELODIES.find((m) => m.id === id);
  if (!melody) throw new Error(`Missing melody ${id}`);
  return melody;
});

/** B♭ instruments read a written note a tone above the sounding one. */
export function transpositionFor(instrumentName: string): Instrument {
  return /^(klarnet|trąbka)/i.test(instrumentName.trim()) ? 'clarinet-bb' : 'c';
}

/** Graj's instrument buttons without Perkusja (it has no pitch to check). */
export function checkInstruments(profileInstruments: readonly string[]): InstrumentChoice[] {
  return orderInstruments(profileInstruments).filter((choice) => choice.name !== 'Perkusja');
}

/** Below this on-device recognition estimate the app does not judge the notes. */
export const RECOGNITION_MIN = 0.7;

export interface DescribeInput {
  graded: GradedRecording;
  recording: { events: NoteEvent[]; bpm: number; frames?: PitchFrame[] };
  ended: AttemptEnd;
}

export interface DifferingNote {
  nr: number;
  name: string;
  what: string;
}

export type CheckDescription =
  | { kind: 'not-recognized' }
  | { kind: 'checked'; matched: number; total: number; summary: string; rhythmHint: string | null; differing: DifferingNote[] };

export function describeCheck(input: DescribeInput): CheckDescription {
  if (input.recording.events.length === 0) return { kind: 'not-recognized' };
  const accuracy = attemptDetails(input).estimate.estimatedAccuracy;
  if (accuracy === null || accuracy < RECOGNITION_MIN) return { kind: 'not-recognized' };

  const counts = summarize(input.graded.result);
  // The right note counts also when it came early or late; the rhythm is only a hint.
  const hits = counts.total - counts.wrongPitch - counts.missing;
  const differing: DifferingNote[] = noteRows(input.graded.result, input.recording.bpm)
    .flatMap((row) => {
      if (row.kind !== 'wrongPitch' && row.kind !== 'missing' && row.kind !== 'extra') return [];
      let what: string = copy.WHAT[row.kind];
      if (row.kind === 'wrongPitch') what = `${what} (${copy.heardInstead(row.played)})`;
      return { nr: row.nr, name: row.kind === 'extra' ? row.played : row.expected, what };
    });
  return {
    kind: 'checked',
    matched: hits,
    total: counts.total,
    summary: copy.summaryText(hits, counts),
    rhythmHint: copy.rhythmHint(counts.late, counts.early),
    differing,
  };
}
