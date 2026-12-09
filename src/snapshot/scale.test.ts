import { describe, expect, it } from 'vitest';
import { bestScale, scaleNotes } from './scale.ts';

function ms(entries: Record<number, number>): number[] {
  const out = new Array<number>(12).fill(0);
  for (const [pc, value] of Object.entries(entries)) out[Number(pc)] = value;
  return out;
}

describe('scaleNotes', () => {
  it('lists the major scale from a tonic', () => {
    expect(scaleNotes(0)).toEqual([0, 2, 4, 5, 7, 9, 11]);
    expect(scaleNotes(7)).toEqual([7, 9, 11, 0, 2, 4, 6]);
  });
});

describe('bestScale', () => {
  it('names a unique, clear scale', () => {
    expect(bestScale(ms({ 0: 100, 2: 100, 4: 100, 5: 100, 7: 100, 9: 100, 11: 100 }))).toEqual({ tonic: 0, fit: 1 });
    expect(bestScale(ms({ 7: 100, 9: 100, 11: 100, 0: 100, 2: 100, 4: 100, 6: 100 }))).toEqual({ tonic: 7, fit: 1 });
  });

  it('tolerates a little playing outside the scale', () => {
    const result = bestScale(ms({ 0: 150, 2: 150, 4: 150, 5: 150, 7: 150, 9: 150, 11: 150, 1: 50 }));
    expect(result?.tonic).toBe(0);
    expect(result?.fit).toBeCloseTo(0.95, 2);
  });

  it('gives null on a tie (a pentatonic run fits several scales)', () => {
    expect(bestScale(ms({ 0: 100, 2: 100, 4: 100, 7: 100, 9: 100 }))).toBeNull();
  });

  it('gives null when the margin over the runner-up is under 5 points', () => {
    // C major vs G major differ only by F / F#; F carries 4% here.
    expect(bestScale(ms({ 0: 160, 2: 160, 4: 160, 5: 40, 7: 160, 9: 160, 11: 160 }))).toBeNull();
    expect(bestScale(ms({ 0: 150, 2: 150, 4: 150, 5: 60, 7: 150, 9: 150, 11: 150 }))).toEqual({ tonic: 0, fit: 1 });
  });

  it('gives null for a chromatic run', () => {
    expect(bestScale(new Array<number>(12).fill(100))).toBeNull();
  });

  it('gives null when the best scale holds less than 85%', () => {
    expect(bestScale(ms({ 0: 100, 2: 100, 4: 100, 5: 100, 7: 100, 9: 100, 11: 100, 1: 100, 3: 100 }))).toBeNull();
  });

  it('gives null with fewer than 5 used pitch classes', () => {
    expect(bestScale(ms({ 0: 100, 4: 100, 7: 100, 11: 100 }))).toBeNull();
    // Five classes exist but one carries under 3%.
    expect(bestScale(ms({ 0: 100, 2: 100, 4: 100, 5: 100, 7: 100 }))).toBeNull(); // tie anyway
    expect(bestScale(ms({ 0: 1000, 4: 1000, 7: 1000, 11: 1000, 2: 10 }))).toBeNull();
  });

  it('gives null without time or with a malformed input', () => {
    expect(bestScale(new Array<number>(12).fill(0))).toBeNull();
    expect(bestScale([1, 2, 3])).toBeNull();
  });
});
