import { describe, expect, it } from 'vitest';
import { createPlayedCounter } from './counter.ts';
import type { HeardFrame } from './heard.ts';

const STEP = 20;

type Kind = 'silence' | 'tone' | 'chord' | 'noise';

function frame(kind: Kind, timeMs: number): HeardFrame {
  switch (kind) {
    case 'tone':
      return { timeMs, hz: 440, clarity: 0.9, levelDb: -25 };
    case 'chord':
      return { timeMs, hz: null, clarity: 0.3, levelDb: -28 };
    case 'noise':
      return { timeMs, hz: null, clarity: 0.1, levelDb: -58 };
    default:
      return { timeMs, hz: null, clarity: 0, levelDb: -80 };
  }
}

/** Feed `[kind, durationMs]` segments back to back, 20 ms apart. */
function run(segments: [Kind, number][]) {
  const counter = createPlayedCounter();
  let t = 0;
  // The first frames set the room level: the player taps Start, then plays.
  for (let i = 0; i < 10; i += 1) {
    counter.push(frame('silence', t));
    t += STEP;
  }
  let last = { heard: false, playing: false };
  for (const [kind, ms] of segments) {
    for (let i = 0; i < ms / STEP; i += 1) {
      last = counter.push(frame(kind, t));
      t += STEP;
    }
  }
  return { counter, last };
}

describe('createPlayedCounter', () => {
  it('counts nothing for silence', () => {
    const { counter } = run([['silence', 10_000]]);
    expect(counter.playedMs()).toBe(0);
    expect(counter.elapsedMs()).toBe(10_180);
  });

  it('counts a steady 10 s tone as about 10 s, including the onset stretch', () => {
    const { counter } = run([['tone', 10_000]]);
    expect(counter.playedMs()).toBeGreaterThanOrEqual(9900);
    expect(counter.playedMs()).toBeLessThanOrEqual(10_000);
  });

  it('counts a low-clarity steady loud signal (chord)', () => {
    const { counter } = run([['chord', 10_000]]);
    expect(counter.playedMs()).toBeGreaterThan(9000);
  });

  it('counts nothing for unpitched low-level noise', () => {
    const { counter } = run([['noise', 10_000]]);
    expect(counter.playedMs()).toBe(0);
  });

  it('does not count a 150 ms blip', () => {
    const { counter } = run([
      ['silence', 1000],
      ['tone', 150],
      ['silence', 3000],
    ]);
    expect(counter.playedMs()).toBe(0);
  });

  it('counts a 1 s rest inside playing', () => {
    const { counter } = run([
      ['tone', 2000],
      ['silence', 1000],
      ['tone', 2000],
    ]);
    expect(counter.playedMs()).toBeGreaterThan(4900);
  });

  it('does not count a 5 s rest', () => {
    const { counter } = run([
      ['tone', 2000],
      ['silence', 5000],
      ['tone', 2000],
    ]);
    // Two runs of about 2 s; the rest is not counted.
    expect(counter.playedMs()).toBeGreaterThan(3800);
    expect(counter.playedMs()).toBeLessThan(4100);
  });

  it('does not count a trailing rest after the last note', () => {
    const { counter } = run([
      ['tone', 2000],
      ['silence', 1500],
    ]);
    expect(counter.playedMs()).toBeLessThanOrEqual(2000);
  });

  it('reports heard and playing live', () => {
    const counter = createPlayedCounter();
    let t = 0;
    counter.push(frame('silence', t));
    t += STEP;
    const states = [];
    for (let i = 0; i < 25; i += 1) {
      states.push(counter.push(frame('tone', t)));
      t += STEP;
    }
    expect(states[0]).toEqual({ heard: true, playing: false });
    expect(states[24]).toEqual({ heard: true, playing: true });
    expect(counter.playedMs()).toBe(480);
  });

  it('keeps the time counted so far when the room is learned again, and treats the next frame as the room', () => {
    const { counter } = run([['tone', 4000]]);
    const before = counter.playedMs();
    expect(before).toBeGreaterThan(3500);
    counter.relearnRoom();
    // The backing is back on the speaker: loud, unpitched, steady. It is the room now.
    let t = 4000 + 10 * STEP + 4000;
    let last = { heard: false, playing: false };
    for (let i = 0; i < 100; i += 1) {
      last = counter.push({ timeMs: t, hz: null, clarity: 0.3, levelDb: -28 });
      t += STEP;
    }
    expect(last.heard).toBe(false);
    expect(counter.playedMs()).toBe(before);
    // Playing above it is counted again.
    for (let i = 0; i < 100; i += 1) {
      counter.push({ timeMs: t, hz: 440, clarity: 0.9, levelDb: -15 });
      t += STEP;
    }
    expect(counter.playedMs()).toBeGreaterThan(before + 1500);
  });
});
