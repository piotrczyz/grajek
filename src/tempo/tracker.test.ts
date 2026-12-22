import { describe, expect, it } from 'vitest';
import { createTempoTracker, type TempoTracker } from './tracker.ts';

const RATE = 22_050;
const CHUNK = 512;

/** Plucked notes: a decaying tone with a few harmonics and a short noisy attack, starting at each given time. */
function pluck(starts: readonly number[], seconds: number): Float32Array {
  const out = new Float32Array(Math.round(seconds * RATE));
  const pitches = [196, 247, 294, 330, 262];
  let seed = 7;
  const noise = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296 - 0.5;
  };
  starts.forEach((at, n) => {
    const f = pitches[n % pitches.length];
    const from = Math.round(at * RATE);
    const length = Math.min(Math.round(0.6 * RATE), out.length - from);
    for (let i = 0; i < length; i += 1) {
      const t = i / RATE;
      const tone = Math.sin(2 * Math.PI * f * t) + 0.5 * Math.sin(2 * Math.PI * 2 * f * t) + 0.25 * Math.sin(2 * Math.PI * 3 * f * t);
      const attack = i < 0.02 * RATE ? noise() * 2 : 0;
      out[from + i] += (0.3 * tone + attack) * Math.exp(-t * 7);
    }
  });
  return out;
}

const steady = (bpm: number, seconds: number) => {
  const beat = 60 / bpm;
  return pluck(Array.from({ length: Math.floor(seconds / beat) }, (_, i) => 0.1 + i * beat), seconds);
};

/** Feeds the take in worklet-sized chunks and returns every answer with the second it came at. */
function feed(tracker: TempoTracker, samples: Float32Array, startSecond = 0) {
  const answers: { at: number; bpm: number | null }[] = [];
  for (let i = 0; i < samples.length; i += CHUNK) {
    const answer = tracker.push(samples.subarray(i, i + CHUNK));
    if (answer !== undefined) answers.push({ at: startSecond + (i + CHUNK) / RATE, bpm: answer });
  }
  return answers;
}

describe('createTempoTracker', () => {
  it('reads a steady 90 BPM take within 4% when the set tempo is 100', () => {
    const answers = feed(createTempoTracker(RATE, 100), steady(90, 10));
    const last = answers[answers.length - 1].bpm;
    expect(last).not.toBeNull();
    expect(Math.abs((last as number) - 90) / 90).toBeLessThan(0.04);
  });

  it('gives no reading for silence', () => {
    const answers = feed(createTempoTracker(RATE, 100), new Float32Array(10 * RATE));
    expect(answers.length).toBeGreaterThan(0);
    expect(answers.filter((a) => a.bpm !== null)).toEqual([]);
  });

  it.each([
    ['digital silence', 0],
    ['faint room noise', 0.02],
  ])('drops the reading soon after the playing stops (%s)', (_, level) => {
    const take = new Float32Array(20 * RATE);
    take.set(steady(90, 10));
    let seed = 3;
    for (let i = 0; i < take.length; i += 1) {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      take[i] += level * (seed / 4294967296 - 0.5);
    }
    const answers = feed(createTempoTracker(RATE, 100), take);
    expect(answers.filter((a) => a.at < 10).at(-1)?.bpm).toBeTypeOf('number');
    // Two quiet seconds and the once-a-second rhythm of the answers.
    const after = answers.filter((a) => a.at > 13);
    expect(after.length).toBeGreaterThanOrEqual(5);
    expect(after.filter((a) => a.bpm !== null)).toEqual([]);
  });

  it('gives no reading for irregularly spaced note starts', () => {
    const gaps = [0.31, 0.93, 0.52, 1.27, 0.44, 0.78, 0.36, 1.11, 0.6, 0.47, 1.02, 0.29, 0.85, 0.4];
    const starts: number[] = [];
    let at = 0.1;
    for (const gap of gaps) {
      starts.push(at);
      at += gap;
    }
    const answers = feed(createTempoTracker(RATE, 100), pluck(starts, 10));
    expect(answers.length).toBeGreaterThan(0);
    expect(answers.filter((a) => a.bpm !== null)).toEqual([]);
  });

  it('answers first after about 5 s of sound and then about once a second', () => {
    const answers = feed(createTempoTracker(RATE, 100), steady(90, 10));
    expect(answers[0].at).toBeGreaterThan(4.7);
    expect(answers[0].at).toBeLessThan(5.3);
    for (let i = 1; i < answers.length; i += 1) expect(answers[i].at - answers[i - 1].at).toBeCloseTo(1, 1);
    expect(answers.length).toBeGreaterThanOrEqual(5);
  });

  it('restarts smoothing when the set tempo changes', () => {
    const tracker = createTempoTracker(RATE, 100);
    const take = steady(90, 12);
    feed(tracker, take.subarray(0, 8 * RATE));
    tracker.setReference(80);
    const after = feed(tracker, take.subarray(8 * RATE), 8);
    // The median of three starts over: the first answer after the change is the new range's own.
    expect(after[0].bpm).not.toBeNull();
    expect(Math.abs((after[0].bpm as number) - 90) / 90).toBeLessThan(0.04);
  });

  it.each([45, 180])('never answers half or double of the set tempo (set %i, played 90)', (reference) => {
    const answers = feed(createTempoTracker(RATE, reference), steady(90, 12));
    expect(answers.length).toBeGreaterThan(0);
    for (const { bpm } of answers) {
      if (bpm === null) continue;
      expect(bpm).not.toBe(90);
      expect(bpm).toBeGreaterThanOrEqual(reference * 0.74 - 1);
      expect(bpm).toBeLessThanOrEqual(reference * 1.35 + 1);
    }
  });
});
