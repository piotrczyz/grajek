import { describe, expect, it } from 'vitest';
import { DEFAULT_PIECE, STYLES } from '../repertoire/index.ts';
import type { Piece } from '../repertoire/index.ts';
import { SCALES } from '../hints/scales.ts';
import { chordAt, stepsPerBar, type SequenceConfig } from '../music/sequencer.ts';
import { rootPitchClass } from '../music/theory.ts';
import { LEAD_HIGH, LEAD_LOW, phraseForBar } from './phrase.ts';
import { RHYTHMS } from './rhythms.ts';

/** Small seeded generator (mulberry32). */
function seeded(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const mod = (n: number, m: number) => ((n % m) + m) % m;

describe('rhythms', () => {
  it('have 3-5 onsets inside one bar and at least one rest', () => {
    for (const rhythm of RHYTHMS) {
      expect(rhythm.length).toBeGreaterThanOrEqual(3);
      expect(rhythm.length).toBeLessThanOrEqual(5);
      expect(rhythm.length).toBeLessThan(stepsPerBar(DEFAULT_PIECE));
      expect(Math.max(...rhythm)).toBeLessThan(stepsPerBar(DEFAULT_PIECE));
    }
  });
});

// Every chord quality, one of them changing in the middle of a bar.
const ALL_QUALITIES: Piece = {
  id: 'all',
  title: 'all',
  origin: 'test',
  beatsPerBar: 4,
  bars: [
    [{ degree: 1, quality: 'maj', beats: 4 }],
    [{ degree: 2, quality: 'min', beats: 4 }],
    [{ degree: 5, quality: 'dom7', beats: 4 }],
    [
      { degree: 6, quality: 'min', beats: 2 },
      { degree: 4, quality: 'maj', beats: 2 },
    ],
  ],
};

describe('phraseForBar', () => {
  const piece = ALL_QUALITIES;
  const perBar = stepsPerBar(piece);
  const bars = piece.bars.length;

  it('uses notes of the chord and its scale at every step, ends on a chord tone, stays in the window', () => {
    const qualities = new Set<string>();
    for (let key = 0; key <= 11; key += 1) {
      const config: SequenceConfig = { piece, style: STYLES[0], key };
      for (let bar = 0; bar < bars; bar += 1) {
        for (let seed = 1; seed <= 5; seed += 1) {
          const phrase = phraseForBar(config, bar * perBar, seeded(seed * 31 + bar));
          const steps = [...phrase.keys()].sort((a, b) => a - b);
          expect(steps.length).toBeGreaterThanOrEqual(3);
          expect(steps.length).toBeLessThanOrEqual(5);
          steps.forEach((step, index) => {
            const chord = chordAt(config, bar * perBar + step);
            qualities.add(chord.quality);
            const root = rootPitchClass(chord.degree, key);
            const { tones, scale } = SCALES[chord.quality];
            const event = phrase.get(step)![0];
            expect(event.voice).toBe('lead');
            const midi = event.midi as number;
            expect(midi).toBeGreaterThanOrEqual(LEAD_LOW);
            expect(midi).toBeLessThanOrEqual(LEAD_HIGH);
            const offset = mod(midi - root, 12);
            expect(scale).toContain(offset);
            if (index === steps.length - 1) expect(tones).toContain(offset);
          });
        }
      }
    }
    expect([...qualities].sort()).toEqual(['dom7', 'maj', 'min']);
  });

  it('is deterministic for a seed and differs from the previous phrase', () => {
    const config: SequenceConfig = { piece: DEFAULT_PIECE, style: STYLES[0], key: 0 };
    expect(phraseForBar(config, 0, seeded(7))).toEqual(phraseForBar(config, 0, seeded(7)));
    const random = seeded(3);
    let previous = phraseForBar(config, 0, random);
    for (let i = 0; i < 20; i += 1) {
      const next = phraseForBar(config, 0, random, previous);
      expect(next).not.toEqual(previous);
      previous = next;
    }
  });
});
