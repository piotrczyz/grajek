import { describe, expect, it } from 'vitest';
import { DEFAULT_PIECE } from '../graj/repertoire/index.ts';
import { audioTimeFor, barMs, MIN_LEAD_MS, nextBarLine, positionAt } from './grid.ts';

const at = (bpm: number) => ({ bpm });

describe('barMs', () => {
  it('is four beats of the tempo', () => {
    expect(barMs(at(120), DEFAULT_PIECE)).toBe(2000);
    expect(barMs(at(60), DEFAULT_PIECE)).toBe(4000);
  });
});

describe('nextBarLine', () => {
  const room = at(120); // bar = 2000 ms
  const base = 1_700_000_000_000; // a multiple of 2000

  it('gives two phones whose "now" differs inside one bar the same bar line and step', () => {
    const a = nextBarLine(base + 100, room, DEFAULT_PIECE, 300);
    const b = nextBarLine(base + 1600, room, DEFAULT_PIECE, 300);
    expect(a.epochMs).toBe(base + 2000);
    expect(b).toEqual(a);
  });

  it('moves one bar on across a bar line', () => {
    const a = nextBarLine(base + 1600, room, DEFAULT_PIECE, 300);
    const b = nextBarLine(base + 1701, room, DEFAULT_PIECE, 300);
    expect(b.epochMs - a.epochMs).toBe(2000);
    expect(b.barIndex - a.barIndex).toBe(1);
  });

  it('honours the minimum lead', () => {
    for (let offset = 0; offset < 2000; offset += 37) {
      const line = nextBarLine(base + offset, room, DEFAULT_PIECE, MIN_LEAD_MS);
      expect(line.epochMs - (base + offset)).toBeGreaterThanOrEqual(MIN_LEAD_MS);
      expect(line.epochMs - (base + offset)).toBeLessThan(MIN_LEAD_MS + 2000);
    }
  });

  it('wraps the 4-bar loop and starts on a bar line step', () => {
    const steps = new Set<number>();
    const perBar = DEFAULT_PIECE.beatsPerBar * 2;
    for (let bar = 0; bar < 9; bar += 1) {
      const line = nextBarLine(base + bar * 2000 + 10, room, DEFAULT_PIECE, 300);
      expect(line.step).toBe(line.barInPiece * perBar);
      expect(line.barInPiece).toBe(line.barIndex % DEFAULT_PIECE.bars.length);
      steps.add(line.step);
    }
    expect([...steps].sort((x, y) => x - y)).toEqual([0, 8, 16, 24]);
  });

  it('agrees across calls for non-integer bar lengths (85 BPM)', () => {
    const room85 = at(85);
    const length = barMs(room85, DEFAULT_PIECE);
    expect(Number.isInteger(length)).toBe(false);
    const now = 1_700_000_001_234;
    const first = nextBarLine(now, room85, DEFAULT_PIECE, 300);
    for (let i = 0; i < 5; i += 1) expect(nextBarLine(now + i * 10, room85, DEFAULT_PIECE, 300).epochMs).toBe(first.epochMs);
    // A phone one hour later lands on a line of the same grid.
    const later = nextBarLine(now + 3_600_000, room85, DEFAULT_PIECE, 300);
    expect(later.epochMs / length).toBeCloseTo(Math.round(later.epochMs / length), 6);
  });
});

describe('positionAt', () => {
  it('maps an epoch time to its bar, the same everywhere', () => {
    const room = at(100); // bar = 2400 ms
    expect(positionAt(2400 * 5 + 1, room, DEFAULT_PIECE)).toEqual({ barIndex: 5, barInPiece: 1, step: 8 });
    expect(positionAt(2400 * 5 + 2399, room, DEFAULT_PIECE).barIndex).toBe(5);
    expect(positionAt(2400 * 6, room, DEFAULT_PIECE).barIndex).toBe(6);
  });
});

describe('audioTimeFor', () => {
  it('maps a wall-clock target onto the audio clock', () => {
    expect(audioTimeFor(10, 1000, 3500)).toBeCloseTo(12.5, 9);
  });
});
