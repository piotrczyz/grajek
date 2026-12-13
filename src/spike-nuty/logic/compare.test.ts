import { describe, expect, it } from 'vitest';
import { compare } from './compare.ts';
import { MELODIES, type Melody, type RefNote } from './melodies.ts';
import type { QuantizedNote } from './quantize.ts';

const melody: Melody = MELODIES.find((m) => m.id === 'panie-janie') as Melody;

function play(note: RefNote, overrides: Partial<QuantizedNote> = {}): QuantizedNote {
  return {
    midi: note.midi,
    startMs: note.startEighth * 500,
    durationMs: note.durationEighths * 500,
    meanCents: 0,
    frames: 10,
    suspectOctave: 0,
    suspectTwelfth: 0,
    meanClarity: 1,
    meanLevelDb: -20,
    startEighth: note.startEighth,
    durationEighths: note.durationEighths,
    ...overrides,
  };
}

const perfect = () => melody.notes.map((note) => play(note));

describe('compare', () => {
  it('scores a perfect performance 100 with all green', () => {
    const result = compare(melody, perfect());
    expect(result.scorePercent).toBe(100);
    expect(result.pitchPercent).toBe(100);
    expect(result.reference.every((r) => r.grade === 'green')).toBe(true);
    expect(result.reference.map((r) => r.playedIndex)).toEqual(melody.notes.map((_, i) => i));
    expect(result.played.every((p) => p.grade === 'green')).toBe(true);
  });

  it('grades a note one eighth late as yellow', () => {
    const played = perfect();
    const note = melody.notes[3];
    played[3] = play(note, { startEighth: note.startEighth + 1, durationEighths: note.durationEighths - 1 });
    const result = compare(melody, played);
    expect(result.reference[3].grade).toBe('yellow');
    expect(result.played[3].grade).toBe('yellow');
    expect(result.reference.filter((r) => r.grade === 'green')).toHaveLength(melody.notes.length - 1);
    expect(result.scorePercent).toBe(Math.round((100 * (melody.notes.length - 0.5)) / melody.notes.length));
    expect(result.pitchPercent).toBe(100);
  });

  it('grades a wrong pitch as red', () => {
    const played = perfect();
    played[2] = play(melody.notes[2], { midi: melody.notes[2].midi + 1 });
    const result = compare(melody, played);
    expect(result.reference[2].grade).toBe('red');
    expect(result.reference[2].playedIndex).toBe(2);
    expect(result.played[2].grade).toBe('red');
  });

  it('grades a missing note as red with playedIndex null', () => {
    const played = perfect();
    played.splice(5, 1);
    const result = compare(melody, played);
    expect(result.reference[5].grade).toBe('red');
    expect(result.reference[5].playedIndex).toBeNull();
    expect(result.reference.filter((r) => r.grade === 'green')).toHaveLength(melody.notes.length - 1);
    expect(result.played.every((p) => p.grade === 'green')).toBe(true);
  });

  it('marks an extra note as extra without lowering the score', () => {
    const played = perfect();
    const extra = play({ midi: 70, startEighth: 9, durationEighths: 1 });
    played.splice(5, 0, extra);
    const result = compare(melody, played);
    expect(result.played[5].grade).toBe('extra');
    expect(result.scorePercent).toBe(100);
    expect(result.reference.every((r) => r.grade === 'green')).toBe(true);
  });

  it('grades a note an octave off red by default and green with ignoreOctave', () => {
    const played = perfect();
    played[4] = play(melody.notes[4], { midi: melody.notes[4].midi + 12 });
    expect(compare(melody, played).reference[4].grade).toBe('red');
    expect(compare(melody, played, { ignoreOctave: true }).reference[4].grade).toBe('green');
  });

  it('scores 0 when nothing was played', () => {
    const result = compare(melody, []);
    expect(result.scorePercent).toBe(0);
    expect(result.reference.every((r) => r.grade === 'red' && r.playedIndex === null)).toBe(true);
  });
  describe('shortened notes (75% rule)', () => {
    const single = (durationEighths: number): Melody => ({
      id: 'test',
      title: 'test',
      beatsPerBar: 4,
      notes: [{ midi: 60, startEighth: 0, durationEighths }],
    });
    const grade = (durationEighths: number, playedEighths: number, rounded = Math.round(playedEighths)) => {
      const m = single(durationEighths);
      const result = compare(m, [play(m.notes[0], { exactEighths: playedEighths, durationEighths: Math.max(1, rounded) })]);
      return result.reference[0];
    };

    it('accepts a quarter played as a dotted eighth and marks it tolerated', () => {
      const r = grade(2, 1.5);
      expect(r.grade).toBe('green');
      expect(r.durationTolerated).toBe(true);
    });

    it('accepts a half played as a dotted quarter', () => {
      const r = grade(4, 3);
      expect(r.grade).toBe('green');
      expect(r.durationTolerated).toBe(true);
    });

    it('accepts a whole note played as 6 of 8 eighths (was orange)', () => {
      const r = grade(8, 6);
      expect(r.grade).toBe('green');
      expect(r.durationTolerated).toBe(true);
    });

    it('keeps a quarter played as an eighth green but not tolerated (as before)', () => {
      const r = grade(2, 1);
      expect(r.grade).toBe('green');
      expect(r.durationTolerated).toBe(false);
    });

    it('still grades a half played as a quarter yellow', () => {
      const r = grade(4, 2);
      expect(r.grade).toBe('yellow');
      expect(r.durationTolerated).toBe(false);
    });

    it('falls back to the rounded duration when exactEighths is absent', () => {
      const m = single(8);
      const result = compare(m, [play(m.notes[0], { durationEighths: 6 })]);
      expect(result.reference[0]).toMatchObject({ grade: 'green', durationTolerated: true });
    });

    it('does not mark a lengthened or exact note as tolerated', () => {
      expect(grade(4, 4).durationTolerated).toBe(false);
      expect(grade(4, 5).durationTolerated).toBe(false);
    });

    it('grades a wrong pitch and a missing note red, never tolerated', () => {
      const m = single(4);
      const wrong = compare(m, [play(m.notes[0], { midi: 61, exactEighths: 3, durationEighths: 3 })]);
      expect(wrong.reference[0]).toMatchObject({ grade: 'red', durationTolerated: false });
      const missing = compare(m, []);
      expect(missing.reference[0]).toMatchObject({ grade: 'red', durationTolerated: false });
    });

    it('still grades a late tolerated note yellow for the onset', () => {
      const m = single(4);
      const result = compare(m, [
        play(m.notes[0], { startEighth: 1, exactEighths: 3, durationEighths: 3 }),
      ]);
      expect(result.reference[0].grade).toBe('yellow');
    });
  });
});
