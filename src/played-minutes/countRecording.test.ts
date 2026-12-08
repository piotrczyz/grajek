import { describe, expect, it } from 'vitest';
import { createPlayedCounter } from './counter.ts';
import { countPlayedMs } from './countRecording.ts';

const SR = 8000;

function tone(seconds: number, hz: number, amplitude: number): Float32Array {
  const out = new Float32Array(Math.round(seconds * SR));
  for (let i = 0; i < out.length; i += 1) out[i] = amplitude * Math.sin((2 * Math.PI * hz * i) / SR);
  return out;
}

function concat(...parts: Float32Array[]): Float32Array {
  const out = new Float32Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.length;
  }
  return out;
}

const roomNoise = (seconds: number) => {
  const out = new Float32Array(Math.round(seconds * SR));
  let seed = 7;
  for (let i = 0; i < out.length; i += 1) {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    out[i] = ((seed / 0x7fffffff) * 2 - 1) * 0.0005;
  }
  return out;
};

describe('countPlayedMs', () => {
  it('counts silence as 0', async () => {
    expect(await countPlayedMs(new Float32Array(SR * 3), SR)).toBe(0);
  });

  it('counts a steady tone after a quiet lead-in as close to its length', async () => {
    const samples = concat(roomNoise(1), tone(3, 440, 0.3));
    const played = await countPlayedMs(samples, SR, { yieldEvery: 20 });
    expect(played).toBeGreaterThan(2500);
    expect(played).toBeLessThanOrEqual(3100);
  });

  it('gives the same result as feeding the same frames to the played counter', async () => {
    const samples = concat(roomNoise(1), tone(2, 440, 0.3), roomNoise(1), tone(1, 330, 0.3));
    // A deterministic detector: pitched when the window is loud.
    const detector = {
      findPitch(input: Float32Array): [number, number] {
        let peak = 0;
        for (const v of input) peak = Math.max(peak, Math.abs(v));
        return peak > 0.05 ? [440, 0.95] : [0, 0.1];
      },
    };
    const viaFunction = await countPlayedMs(samples, SR, { createDetector: () => detector });

    const counter = createPlayedCounter();
    const hop = Math.round(SR * 0.02);
    for (let end = 2048; end <= samples.length; end += hop) {
      const window = samples.subarray(end - 2048, end);
      const [hz, clarity] = detector.findPitch(window);
      let sum = 0;
      for (const v of window) sum += v * v;
      const rms = Math.sqrt(sum / window.length);
      counter.push({
        timeMs: (end / SR) * 1000,
        hz: hz > 0 ? hz : null,
        clarity,
        levelDb: rms > 0 ? Math.max(-100, 20 * Math.log10(rms)) : -100,
      });
    }
    expect(viaFunction).toBe(counter.playedMs());
    expect(viaFunction).toBeGreaterThan(0);
  });
});
