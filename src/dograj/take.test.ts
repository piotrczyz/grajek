import { describe, expect, it } from 'vitest';
import { PIECES } from '../graj/repertoire/index.ts';
import {
  baseLengthMs,
  countInMs,
  MIN_BACKING_SECONDS,
  passesFor,
  passMs,
  pieceOf,
  type BackingBase,
} from './take.ts';

const base = (bpm: number): BackingBase => ({ kind: 'backing', pieceId: PIECES[0].id, styleId: 'pop', bpm, key: 0 });

describe('take length', () => {
  const piece = PIECES[0];

  it('is one count-in bar of the piece at the tempo', () => {
    expect(countInMs(piece, 120)).toBe(2000);
    expect(countInMs(piece, 60)).toBe(4000);
  });

  it('is a pass of all bars of the piece', () => {
    expect(passMs(piece, 120)).toBe(8000);
  });

  it('covers at least the minimum with whole passes, at every tempo', () => {
    for (const bpm of [60, 80, 100, 110, 140]) {
      const passes = passesFor(piece, bpm);
      expect(passes * passMs(piece, bpm)).toBeGreaterThanOrEqual(MIN_BACKING_SECONDS * 1000);
      expect((passes - 1) * passMs(piece, bpm)).toBeLessThan(MIN_BACKING_SECONDS * 1000);
    }
  });

  it('adds the count-in bar to the passes', () => {
    const b = base(120);
    expect(baseLengthMs(b)).toBe(2000 + passesFor(piece, 120) * 8000);
  });

  it('falls back to the default piece for an unknown id', () => {
    expect(pieceOf({ ...base(100), pieceId: 'nope' })).toBe(PIECES[0]);
  });
});
