import { describe, expect, it } from 'vitest';
import { gradeRecording, melodyLengthEighths, type NoteEvent } from '../spike-nuty/logic/index.ts';
import { summarize } from '../spike-nuty/results.ts';
import { toAlignedBars } from '../spike-nuty/staffModel.ts';
import { alignToMelody, gradeLeniently } from './lenientGrading.ts';
import { CHECK_MELODIES } from './melodyCheck.ts';

// Wlazł kotek: G E E F | D D C E | G E E F | D D C(half)
const melody = CHECK_MELODIES[0];
const total = melody.notes.length;
const BPM = 60;
const EIGHTH = 500;

function event(midi: number, startMs: number, durationMs: number): NoteEvent {
  return {
    midi,
    startMs,
    durationMs,
    meanCents: 2,
    frames: 20,
    suspectOctave: 0,
    suspectTwelfth: 0,
    meanClarity: 0.95,
    meanLevelDb: -21,
  };
}

const play = (offset: (i: number) => number = () => 0, share = 0.9) =>
  melody.notes.map((n, i) => event(n.midi, n.startEighth * EIGHTH + offset(i), n.durationEighths * EIGHTH * share));

const counts = (events: NoteEvent[]) => summarize(gradeLeniently(melody, events, BPM).graded.result);
const strictGood = (events: NoteEvent[]) =>
  summarize(gradeRecording(melody, events, BPM, { ignoreOctave: true, autoLatency: true }).result).good;

describe('gradeLeniently', () => {
  it('accepts entries that wobble by almost a full eighth, which the strict rules do not', () => {
    const events = play((i) => [0, 400, -400][i % 3]);
    expect(strictGood(events)).toBeLessThan(total);
    expect(counts(events)).toMatchObject({ good: total, late: 0, early: 0, extra: 0 });
  });

  it('does not judge the length of a note', () => {
    expect(counts(play(undefined, 0.2))).toMatchObject({ good: total, rhythm: 0 });
  });

  it('still tells a note far off the beat from one on it', () => {
    expect(counts(play((i) => (i === 3 ? 850 : 0)))).toMatchObject({ good: total - 1, late: 1 });
  });

  it('still sees wrong and missing notes', () => {
    const events = play();
    events[0].midi += 1;
    events.splice(6, 1);
    expect(counts(events)).toMatchObject({ good: total - 2, wrongPitch: 1, missing: 1 });
  });

  it('joins one note that the microphone heard as two', () => {
    const events = play();
    events.splice(3, 1, event(65, 3000, 300), event(65, 3400, 500));
    expect(counts(events)).toMatchObject({ good: total, extra: 0 });
  });

  it('splits two repeated notes heard as one long note', () => {
    const events = play();
    events.splice(1, 2, event(64, 1000, 1900));
    expect(counts(events)).toMatchObject({ good: total, missing: 0 });
  });

  it('splits them also when the long note started late and stands for the second one', () => {
    const events = play();
    events.splice(1, 2, event(64, 1350, 1250));
    expect(counts(events)).toMatchObject({ good: total, missing: 0 });
  });

  it('keeps a repeated note missing when only the first one sounded', () => {
    const events = play();
    events.splice(2, 1);
    expect(counts(events)).toMatchObject({ good: total - 1, missing: 1 });
  });

  it('returns the events in raw time, before the latency correction', () => {
    const { graded, events } = gradeLeniently(melody, play(() => 200), BPM);
    expect(graded.correctionMs).toBe(200);
    expect(events[0].startMs).toBe(200);
    expect(graded.events[0].startMs).toBe(0);
  });

  it('handles an empty recording', () => {
    expect(counts([])).toMatchObject({ good: 0, missing: total });
  });
});

describe('alignToMelody', () => {
  it('draws short and slightly shifted notes like the written ones, without eighths and rests', () => {
    const { graded } = gradeLeniently(melody, play((i) => [0, 400, -400][i % 3], 0.2), BPM);
    const bars = toAlignedBars(alignToMelody(graded.result), melodyLengthEighths(melody));
    for (const bar of bars) {
      const shape = (slots: typeof bar.reference) => slots.map((s) => [s.kind, s.key, s.duration, s.startEighth]);
      expect(shape(bar.played!)).toEqual(shape(bar.reference));
    }
  });

  it('does not let an extra note cut a hit note short, but still counts it', () => {
    const events = play();
    // A stray A just before the third note, inside the second one.
    events.splice(1, 1, event(64, 1000, 400), event(69, 1500, 300));
    const { graded } = gradeLeniently(melody, events, BPM);
    expect(summarize(graded.result)).toMatchObject({ good: total, extra: 1 });
    const [bar] = toAlignedBars(alignToMelody(graded.result), melodyLengthEighths(melody));
    expect(bar.played!.map((s) => [s.key, s.duration])).toEqual(bar.reference.map((s) => [s.key, s.duration]));
  });

  it('still draws an extra note played outside the hit ones', () => {
    const events = play();
    events.splice(14, 1);
    events.push(event(60, 14000, 900), event(69, 16500, 400));
    const { graded } = gradeLeniently(melody, events, BPM);
    const bars = toAlignedBars(alignToMelody(graded.result), melodyLengthEighths(melody));
    expect(bars.flatMap((b) => b.played!).filter((s) => s.grade === 'extra')).toHaveLength(1);
  });
});
