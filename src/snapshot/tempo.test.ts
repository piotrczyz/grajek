import { describe, expect, it } from 'vitest';
import { createTempoTrail } from './tempo.ts';

describe('createTempoTrail', () => {
  it('reports a single tempo for a session without changes', () => {
    const trail = createTempoTrail(1000, 90);
    expect(trail.summary(61_000)).toEqual({ mainBpm: 90, minBpm: 90, maxBpm: 90 });
  });

  it('takes the BPM with most time as main and the held BPMs as the range', () => {
    const trail = createTempoTrail(0, 80);
    trail.change(100, 20_000); // 80 for 20 s
    trail.change(90, 80_000); // 100 for 60 s
    expect(trail.summary(100_000)).toEqual({ mainBpm: 100, minBpm: 80, maxBpm: 100 }); // 90 for 20 s
  });

  it('ignores short blips in the range', () => {
    const trail = createTempoTrail(0, 90);
    trail.change(140, 30_000);
    trail.change(60, 32_000); // 2 s at 140
    trail.change(90, 33_000); // 1 s at 60
    expect(trail.summary(120_000)).toEqual({ mainBpm: 90, minBpm: 90, maxBpm: 90 });
  });

  it('adds time of a BPM visited several times', () => {
    const trail = createTempoTrail(0, 70);
    trail.change(80, 10_000);
    trail.change(70, 14_000);
    trail.change(80, 20_000);
    trail.change(70, 22_000);
    // 70: 10 + 6 + (end) 8 = 24 s; 80: 4 + 2 = 6 s -> held, so the range widens.
    expect(trail.summary(30_000)).toEqual({ mainBpm: 70, minBpm: 70, maxBpm: 80 });
  });

  it('counts the time of the last tempo up to the end and tolerates the same BPM twice', () => {
    const trail = createTempoTrail(0, 90);
    trail.change(90, 5_000);
    trail.change(110, 10_000);
    expect(trail.summary(70_000)).toEqual({ mainBpm: 110, minBpm: 90, maxBpm: 110 });
  });

  it('settles a tie in favour of the first tempo reached and survives odd times', () => {
    const trail = createTempoTrail(0, 90);
    trail.change(100, 10_000);
    expect(trail.summary(20_000).mainBpm).toBe(90);
    expect(createTempoTrail(5000, 90).summary(0)).toEqual({ mainBpm: 90, minBpm: 90, maxBpm: 90 });
  });
});
