import { describe, expect, it } from 'vitest';
import { COUNTER_OPTIONS, HEARD_OPTIONS, createHeardGate, type HeardFrame } from './heard.ts';

const STEP = 20;

function frames(
  fromMs: number,
  durationMs: number,
  make: (i: number) => Omit<HeardFrame, 'timeMs'>,
): HeardFrame[] {
  const out: HeardFrame[] = [];
  for (let i = 0; i * STEP < durationMs; i += 1) {
    out.push({ timeMs: fromMs + i * STEP, ...make(i) });
  }
  return out;
}

const silence = { hz: null, clarity: 0, levelDb: -80 };

function heardCount(list: HeardFrame[], gate = createHeardGate()): number {
  return list.filter((f) => gate.push(f)).length;
}

describe('tunable constants', () => {
  it('pins the documented defaults so a retune is a visible change', () => {
    expect(HEARD_OPTIONS).toMatchObject({
      minLevelDb: -50,
      floorMarginDb: 12,
      clarity: 0.5,
      steadyWindowMs: 300,
    });
    expect(COUNTER_OPTIONS).toEqual({ onsetMs: 300, bridgeMs: 2000 });
  });
});

describe('createHeardGate', () => {
  it('hears nothing in silence', () => {
    expect(heardCount(frames(0, 5000, () => silence))).toBe(0);
  });

  it('hears a clear tone', () => {
    const gate = createHeardGate();
    heardCount(frames(0, 400, () => silence), gate);
    const tone = frames(400, 1000, () => ({ hz: 440, clarity: 0.9, levelDb: -25 }));
    expect(heardCount(tone, gate)).toBe(tone.length);
  });

  it('hears a loud steady signal with low clarity (a chord)', () => {
    const gate = createHeardGate();
    heardCount(frames(0, 400, () => silence), gate);
    const chord = frames(400, 2000, () => ({ hz: null, clarity: 0.3, levelDb: -28 }));
    const heard = heardCount(chord, gate);
    // The first ~300 ms only fill the steady window.
    expect(heard).toBeGreaterThan(chord.length - 20);
  });

  it('does not hear unpitched noise below the level floor', () => {
    const noise = frames(0, 3000, (i) => ({ hz: null, clarity: 0.1, levelDb: -58 + (i % 3) }));
    expect(heardCount(noise)).toBe(0);
  });

  it('does not hear unpitched noise whose level fluctuates (speech-like)', () => {
    const talk = frames(0, 3000, (i) => ({
      hz: null,
      clarity: 0.2,
      levelDb: i % 10 < 5 ? -30 : -44,
    }));
    expect(heardCount(talk)).toBe(0);
  });

  it('does not let a loud pitched frame below the level floor count', () => {
    const quiet = frames(0, 1000, () => ({ hz: 440, clarity: 0.95, levelDb: -60 }));
    expect(heardCount(quiet)).toBe(0);
  });

  it('raises the bar to ambient floor + margin in a noisy room', () => {
    const gate = createHeardGate();
    // Room at -42 dB (above the -50 level floor): the first frame is the room.
    const room = frames(0, 2000, (i) => ({ hz: null, clarity: 0.1, levelDb: -42 - (i % 2) }));
    heardCount(room, gate);
    expect(gate.floorDb()).toBeLessThanOrEqual(-42);
    // A pitched frame 6 dB above the room is not enough, 15 dB above is.
    expect(gate.push({ timeMs: 2000, hz: 300, clarity: 0.9, levelDb: -36 })).toBe(false);
    expect(gate.push({ timeMs: 2020, hz: 300, clarity: 0.9, levelDb: -27 })).toBe(true);
  });

  it('floor falls at once and rises slowly while nothing is heard', () => {
    const gate = createHeardGate();
    gate.push({ timeMs: 0, hz: null, clarity: 0, levelDb: -70 });
    expect(gate.floorDb()).toBe(-70);
    gate.push({ timeMs: 1000, hz: null, clarity: 0, levelDb: -60 });
    expect(gate.floorDb()).toBeCloseTo(-67, 5);
    gate.push({ timeMs: 1020, hz: null, clarity: 0, levelDb: -90 });
    expect(gate.floorDb()).toBe(-90);
  });

  it('does not raise the floor during long heard playing', () => {
    const gate = createHeardGate();
    gate.push({ timeMs: 0, hz: null, clarity: 0, levelDb: -80 });
    const tone = frames(20, 60_000, () => ({ hz: 440, clarity: 0.9, levelDb: -25 }));
    expect(heardCount(tone, gate)).toBe(tone.length);
    expect(gate.floorDb()).toBeLessThan(-70);
  });
});

describe('relearnRoom', () => {
  const loudRoom = { hz: null, clarity: 0.1, levelDb: -30 };
  const tone = { hz: 440, clarity: 0.9, levelDb: -15 };

  it('takes the next frame as the room: a louder room is no longer heard as playing', () => {
    const gate = createHeardGate();
    heardCount(frames(0, 1000, () => silence), gate);
    // The backing comes back on the speaker: steady and loud, but with a pitch.
    const backing = { hz: 330, clarity: 0.9, levelDb: -30 };
    expect(heardCount(frames(1000, 200, () => backing), gate)).toBeGreaterThan(0);
    gate.relearnRoom();
    expect(gate.floorDb()).toBeLessThan(-70);
    gate.push({ timeMs: 1300, ...backing });
    expect(gate.floorDb()).toBe(-30);
    expect(heardCount(frames(1320, 500, () => loudRoom), gate)).toBe(0);
  });

  it('still hears a tone above the relearned room', () => {
    const gate = createHeardGate();
    gate.push({ timeMs: 0, ...silence });
    gate.relearnRoom();
    gate.push({ timeMs: 20, ...loudRoom });
    expect(heardCount(frames(40, 200, () => tone), gate)).toBeGreaterThan(0);
  });
});
