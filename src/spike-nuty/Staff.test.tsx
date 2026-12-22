import { render } from '@testing-library/react';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { compare, MELODIES, melodyLengthEighths, type Melody, type QuantizedNote, type RefNote } from './logic/index.ts';
import { Staff } from './Staff.tsx';
import { GRADE_COLOURS, GRADE_MARKS, referenceBars, toAlignedBars } from './staffModel.ts';

const melody: Melody = MELODIES.find((m) => m.id === 'panie-janie') as Melody;

function play(note: RefNote, overrides: Partial<QuantizedNote> = {}): QuantizedNote {
  return {
    midi: note.midi,
    startMs: 0,
    durationMs: 0,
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

/** Note 0 ok, note 1 orange (a rhythm slip), note 2 wrong (error), note 3 missing, plus one extra note. */
function mixedBars() {
  const n = melody.notes;
  const played = [
    play(n[0]),
    play(n[1], { startEighth: n[1].startEighth + 1, durationEighths: 1 }),
    play(n[2], { midi: n[2].midi + 1 }),
    ...n.slice(4).map((note) => play(note)),
    play(n[0], { midi: 50, startEighth: 33 }),
  ];
  return toAlignedBars(compare(melody, played), melodyLengthEighths(melody));
}

describe('Staff status glyphs', () => {
  beforeAll(() => {
    // VexFlow measures text on a canvas; jsdom has none and logs a warning per call.
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  });

  it('shows four different glyphs under the played row for ok, orange, error and extra notes', () => {
    const { container } = render(<Staff bars={mixedBars()} />);
    const marks = [...container.querySelectorAll('text[data-grade]')];
    const kinds = new Set(marks.map((m) => m.getAttribute('data-grade')));
    expect(kinds).toEqual(new Set(['green', 'yellow', 'red', 'extra']));
    const glyphs = new Set(marks.map((m) => m.textContent));
    expect(glyphs).toEqual(new Set(Object.values(GRADE_MARKS)));
    expect(glyphs.size).toBe(4);
  });

  it('draws each glyph in its status colour, bold, at least 13 px', () => {
    const { container } = render(<Staff bars={mixedBars()} />);
    for (const mark of container.querySelectorAll('text[data-grade]')) {
      const grade = mark.getAttribute('data-grade') as keyof typeof GRADE_MARKS;
      expect(mark.getAttribute('font-weight')).toBe('bold');
      expect(Number(mark.getAttribute('font-size'))).toBeGreaterThanOrEqual(13);
      if (grade !== 'extra') expect(mark.getAttribute('fill')).toBe(GRADE_COLOURS[grade]);
    }
  });

  it('marks the red rest of a missed note', () => {
    const { container } = render(<Staff bars={mixedBars()} />);
    // Notes 2 (wrong) and 3 (missing) are both red: two red glyphs in bar 1.
    expect(container.querySelectorAll('text[data-grade="red"]').length).toBeGreaterThanOrEqual(2);
  });

  it('draws no glyph for the reference row alone', () => {
    const { container } = render(<Staff bars={referenceBars(melody)} />);
    expect(container.querySelectorAll('text[data-grade]')).toHaveLength(0);
  });
});
