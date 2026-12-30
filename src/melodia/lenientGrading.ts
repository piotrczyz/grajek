// The gentle grading of "Sprawdź melodię": hitting the right note is what
// counts. The length of a note is not judged, and an entry far off the beat
// becomes a hint, not a mistake. The hidden spike screen keeps the strict rules.
import {
  eighthMs,
  gradeRecording,
  pitchClass,
  type CompareResult,
  type GradedRecording,
  type Melody,
  type NoteEvent,
} from '../spike-nuty/logic/index.ts';

const TOLERANCES = { onsetToleranceEighths: 1, durationToleranceEighths: Infinity };

/** One long note stands for two repeated ones when it fills this share of each. */
const MERGED_MIN_SHARE = 0.4;

export interface LenientGrading {
  graded: GradedRecording;
  /** The events behind `graded`, in the raw (uncorrected) time of the recording. */
  events: NoteEvent[];
}

const endMs = (event: NoteEvent) => event.startMs + event.durationMs;

/**
 * Undoes two mistakes the microphone makes with repeated notes. One note heard
 * as two loses its extra piece; two same-pitch notes played without a clear
 * break, heard as one long note, become two again.
 */
function repairRepeats(melody: Melody, result: CompareResult, eighth: number): NoteEvent[] {
  const events: Array<NoteEvent | null> = result.played.map((p) => ({ ...p.note }));
  const refOf = new Map<number, number>();
  result.reference.forEach((r, i) => {
    if (r.playedIndex !== null && r.grade !== 'red') refOf.set(r.playedIndex, i);
  });

  for (const [j, refIndex] of refOf) {
    const ref = melody.notes[refIndex];
    const from = (ref.startEighth - 1) * eighth;
    const to = (ref.startEighth + ref.durationEighths) * eighth;
    for (const step of [-1, 1]) {
      for (let k = j + step; result.played[k]?.grade === 'extra'; k += step) {
        const kept = events[j] as NoteEvent;
        const piece = events[k];
        if (piece === null || pitchClass(piece.midi) !== pitchClass(kept.midi)) break;
        if (piece.startMs < from || piece.startMs >= to) break;
        const startMs = Math.min(kept.startMs, piece.startMs);
        events[j] = { ...kept, startMs, durationMs: Math.max(endMs(kept), endMs(piece)) - startMs };
        events[k] = null;
      }
    }
  }

  // Which event sounds for each written note; a split fills in the missing one.
  const eventFor = result.reference.map((r) =>
    r.playedIndex === null || r.grade === 'red' ? null : events[r.playedIndex],
  );
  const splitOff: NoteEvent[] = [];
  const fills = (event: NoteEvent, refIndex: number) => {
    const { startEighth, durationEighths } = melody.notes[refIndex];
    const from = Math.max(event.startMs, startEighth * eighth);
    const to = Math.min(endMs(event), (startEighth + durationEighths) * eighth);
    return to - from >= MERGED_MIN_SHARE * durationEighths * eighth;
  };
  result.reference.forEach((r, i) => {
    if (r.playedIndex !== null) return;
    for (const neighbour of [i - 1, i + 1]) {
      const event = eventFor[neighbour];
      if (!event || melody.notes[neighbour].midi !== r.note.midi) continue;
      if (!fills(event, i) || !fills(event, neighbour)) continue;
      const boundaryMs = melody.notes[Math.max(i, neighbour)].startEighth * eighth;
      const second: NoteEvent = { ...event, startMs: boundaryMs, durationMs: endMs(event) - boundaryMs };
      event.durationMs = boundaryMs - event.startMs;
      splitOff.push(second);
      eventFor[Math.min(i, neighbour)] = event;
      eventFor[Math.max(i, neighbour)] = second;
      return;
    }
  });

  return [...events.filter((event) => event !== null), ...splitOff].sort((x, y) => x.startMs - y.startMs);
}

/** Grades written-pitch events against the melody by the gentle rules. */
export function gradeLeniently(melody: Melody, written: NoteEvent[], bpm: number): LenientGrading {
  const options = { ignoreOctave: true, tolerances: TOLERANCES };
  const first = gradeRecording(melody, written, bpm, { ...options, autoLatency: true });
  const events = repairRepeats(melody, first.result, eighthMs(bpm));
  const { result } = gradeRecording(melody, events, bpm, { ...options, autoLatency: false });
  return {
    graded: { ...first, result, events },
    events: events.map((event) => ({ ...event, startMs: event.startMs + first.correctionMs })),
  };
}

/**
 * The result as the staff should draw it: every played note paired with a
 * written one stands right under it and has its value, so small differences of
 * length and timing do not turn into eighths and rests nobody meant to play.
 * An extra note is left out where it would cut such a note short; the list
 * below the staff still names it.
 */
export function alignToMelody(result: CompareResult): CompareResult {
  const matched = result.reference.filter((r) => r.playedIndex !== null);
  const covered = (eighth: number) =>
    matched.some(({ note }) => eighth >= note.startEighth && eighth < note.startEighth + note.durationEighths);

  const played: CompareResult['played'] = [];
  const newIndex = new Map<number, number>();
  result.played.forEach((p, j) => {
    const ref = matched.find((r) => r.playedIndex === j);
    if (!ref && covered(p.note.startEighth)) return;
    newIndex.set(j, played.length);
    const { startEighth, durationEighths } = ref ? ref.note : p.note;
    played.push({ ...p, note: { ...p.note, startEighth, durationEighths } });
  });
  const reference = result.reference.map((r) => ({
    ...r,
    playedIndex: r.playedIndex === null ? null : (newIndex.get(r.playedIndex) ?? null),
  }));
  return { ...result, reference, played };
}
