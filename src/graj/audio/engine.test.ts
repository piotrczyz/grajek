import { describe, expect, it, vi } from 'vitest';
import { STYLES } from '../repertoire/index.ts';
import { createBackingEngine } from './engine.ts';
import { createFakeBackingContext } from './fakeContext.ts';

const TICK = 25;

/** A controllable timer: `run(ms)` advances the fake clock in 25 ms ticks and calls the engine's tick each time. */
function harness(initial = { styleId: 'pop', bpm: 120, key: 0 }) {
  const fake = createFakeBackingContext();
  let tick: (() => void) | null = null;
  const cancel = vi.fn(() => {
    tick = null;
  });
  const every = vi.fn((fn: () => void) => {
    tick = fn;
    return cancel;
  });
  const engine = createBackingEngine(fake.ctx, initial, { every });
  const run = (ms: number) => {
    for (let elapsed = 0; elapsed < ms; elapsed += TICK) {
      fake.advance(TICK / 1000);
      tick?.();
    }
  };
  return { fake, engine, run, every, cancel, isTicking: () => tick !== null };
}

describe('start', () => {
  it('schedules the first event within 0.2 s of start() on the fake clock, with no await', () => {
    const { fake, engine } = harness();
    fake.setTime(10);
    engine.start();
    // Synchronously, before any microtask: the first notes are already scheduled.
    expect(fake.started.length).toBeGreaterThan(0);
    const first = Math.min(...fake.started.map((s) => s.at));
    expect(first).toBeGreaterThanOrEqual(10);
    expect(first - 10).toBeLessThan(0.2);
  });

  it('sets the master gain once and never touches its value afterwards', () => {
    const { fake, engine, run } = harness();
    engine.start();
    run(3000);
    const master = fake.gains[0].gain;
    expect(master.valueSets).toBe(1);
    expect(master.calls).toEqual([]);
  });

  it('starts only once', () => {
    const { engine, every } = harness();
    engine.start();
    engine.start();
    expect(every).toHaveBeenCalledTimes(1);
  });

  it('tells listeners when the clock reaches the first sound', () => {
    const { engine, run } = harness();
    const cb = vi.fn();
    engine.start();
    engine.onSounding(cb);
    expect(cb).not.toHaveBeenCalled();
    run(100);
    expect(cb).toHaveBeenCalledTimes(1);
    run(500);
    expect(cb).toHaveBeenCalledTimes(1);
  });
});

describe('live controls', () => {
  // 120 BPM, 8th-note steps: one step is 0.25 s, a bar 2 s.
  it('schedules nothing twice: events come once, at step spacing', () => {
    const { fake, engine, run } = harness();
    engine.start();
    run(1000);
    const noise = fake.started.filter((s) => s.kind === 'noise').map((s) => s.at);
    expect(new Set(noise).size).toBe(noise.length);
    for (let i = 1; i < noise.length; i += 1) expect(noise[i] - noise[i - 1]).toBeCloseTo(0.5, 5);
  });

  it('applies a tempo change from the next step', () => {
    const { fake, engine, run } = harness();
    engine.start();
    run(500);
    engine.setTempo(60);
    run(2000);
    const times = [...new Set(fake.started.filter((s) => s.kind === 'noise').map((s) => s.at))];
    const gaps = times.slice(1).map((t, i) => +(t - times[i]).toFixed(3));
    expect(gaps[0]).toBe(0.5);
    expect(gaps[gaps.length - 1]).toBe(1);
  });

  it('applies a key change from the next bar line, not mid-bar', () => {
    const { engine, run } = harness();
    const chords: string[] = [];
    engine.onChord((chord) => chords.push(chord.name));
    engine.start();
    run(600); // inside bar 1 (C major, 0.05-2.05 s)
    engine.setKey(2);
    run(4000);
    // Bar 1 stays in C, the second bar (G7 then C) is transposed up a tone: A7, D.
    expect(chords.slice(0, 3)).toEqual(['C', 'A7', 'D']);
  });

  it('changes style from the next bar line', () => {
    const { fake, engine, run } = harness();
    engine.start();
    run(600);
    engine.setStyle('ballada');
    run(2500);
    // pop has hats from the start; ballada has none: no noise events after the second bar begins.
    const noise = fake.started.filter((s) => s.kind === 'noise').map((s) => s.at);
    expect(noise.some((at) => at < 2.05)).toBe(true);
    expect(noise.some((at) => at >= 2.1)).toBe(false);
    expect(STYLES.map((s) => s.id)).toContain('ballada');
  });
});

describe('answer game turns', () => {
  it('reports turns on change only and passes setGame to the sequencer', () => {
    const { engine, run } = harness();
    const turns: unknown[] = [];
    engine.onTurn((turn) => turns.push(turn));
    engine.start();
    run(500);
    // Game off: only the value given on subscribe once started would appear; nothing changes.
    expect(turns.filter((turn) => turn !== null)).toEqual([]);
    engine.setGame(true);
    run(9000);
    const seen = turns.filter((turn) => turn !== null);
    expect(seen.slice(0, 4)).toEqual(['call', 'answer', 'call', 'answer']);
    engine.setGame(false);
    run(4000);
    expect(turns[turns.length - 1]).toBeNull();
  });

  it('reports the turn again after the game is toggled off and on within one bar', () => {
    const { engine, run } = harness();
    const turns: unknown[] = [];
    engine.onTurn((turn) => turns.push(turn));
    engine.start();
    engine.setGame(true);
    // Advance until the answer bar has been scheduled.
    for (let i = 0; i < 40 && turns[turns.length - 1] !== 'answer'; i++) run(250);
    expect(turns[turns.length - 1]).toBe('answer');
    // Inside that bar, toggling off and on is adopted only at the next bar line.
    const before = turns.length;
    engine.setGame(false);
    engine.setGame(true);
    run(400);
    expect(turns.slice(before)).toContain('answer');
  });

  it('delivers the current turn to a late subscriber once started', () => {
    const { engine, run } = harness();
    engine.start();
    engine.setGame(true);
    run(300);
    const cb = vi.fn();
    engine.onTurn(cb);
    expect(cb).toHaveBeenCalledTimes(1);
  });
});

describe('chord callback and stop', () => {
  it('reports the chord following the progression', () => {
    const { engine, run } = harness();
    const chords: string[] = [];
    engine.onChord((chord) => chords.push(chord.name));
    engine.start();
    run(7000);
    expect(chords.slice(0, 5)).toEqual(['C', 'G7', 'C', 'G7', 'C']);
  });

  it('delivers the current chord to a late subscriber at once', () => {
    const { engine, run } = harness();
    engine.start();
    run(200);
    const cb = vi.fn();
    engine.onChord(cb);
    expect(cb).toHaveBeenCalledWith(expect.objectContaining({ name: 'C' }));
  });

  it('stop() is idempotent, clears the timer and schedules nothing afterwards', () => {
    const { fake, engine, run, cancel, isTicking } = harness();
    engine.start();
    run(500);
    engine.stop();
    engine.stop();
    expect(cancel).toHaveBeenCalledTimes(1);
    expect(isTicking()).toBe(false);
    const count = fake.started.length;
    run(2000);
    expect(fake.started.length).toBe(count);
    const ramps = fake.gains[0].gain.calls.filter((c) => c.method === 'linearRampToValueAtTime');
    expect(ramps).toHaveLength(1);
    expect(ramps[0].args[0]).toBe(0);
  });

  it('does not start after stop', () => {
    const { fake, engine } = harness();
    engine.stop();
    engine.start();
    expect(fake.started).toHaveLength(0);
  });
});
