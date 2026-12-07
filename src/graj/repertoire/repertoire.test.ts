import { describe, expect, it } from 'vitest';
import { DEFAULT_PIECE, DEFAULT_STYLE_ID, findStyle, PIECES, STEPS_PER_BEAT, STYLES } from './index.ts';

describe('repertoire data', () => {
  it('has one starter piece and three styles with unique ids', () => {
    expect(PIECES).toHaveLength(1);
    expect(STYLES).toHaveLength(3);
    expect(new Set(PIECES.map((piece) => piece.id)).size).toBe(PIECES.length);
    expect(new Set(STYLES.map((style) => style.id)).size).toBe(STYLES.length);
    expect(DEFAULT_PIECE).toBe(PIECES[0]);
    expect(STYLES.map((style) => style.id)).toContain(DEFAULT_STYLE_ID);
  });

  it('makes the chord spans of every bar add up to the meter', () => {
    for (const piece of PIECES) {
      expect(piece.bars.length).toBeGreaterThan(0);
      for (const bar of piece.bars) {
        expect(bar.reduce((sum, span) => sum + span.beats, 0)).toBe(piece.beatsPerBar);
      }
    }
  });

  it('gives every style a pad and one pattern slot per step of the bar', () => {
    const steps = DEFAULT_PIECE.beatsPerBar * STEPS_PER_BEAT;
    for (const style of STYLES) {
      expect(style.pad.velocity).toBeGreaterThan(0);
      expect(style.defaultBpm).toBeGreaterThanOrEqual(60);
      expect(style.defaultBpm).toBeLessThanOrEqual(140);
      for (const pattern of [style.bass, style.comp, style.kick, style.hat]) {
        expect(pattern).toHaveLength(steps);
      }
    }
  });

  it('finds a style by id and falls back to the first one', () => {
    expect(findStyle('ska').label).toBe('Skocznie');
    expect(findStyle('nope')).toBe(STYLES[0]);
  });
});
