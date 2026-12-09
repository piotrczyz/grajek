import { describe, expect, it } from 'vitest';
import { decodePcm, encodePcm } from './pcm.ts';

describe('pcm codec', () => {
  it('round-trips within 1/32767 and joins chunks', () => {
    const a = Float32Array.from([0, 0.5, -0.5]);
    const b = Float32Array.from([0.123456, -0.987654, 1, -1]);
    const buffer = encodePcm([a, b]);
    expect(buffer.byteLength).toBe(14);
    const back = decodePcm(buffer);
    const all = [...a, ...b];
    expect(back).toHaveLength(all.length);
    all.forEach((v, i) => expect(Math.abs(back[i] - v)).toBeLessThanOrEqual(1 / 32767));
  });

  it('clamps out-of-range samples', () => {
    const back = decodePcm(encodePcm([Float32Array.from([2, -3])]));
    expect(back[0]).toBeCloseTo(1, 5);
    expect(back[1]).toBeCloseTo(-1, 5);
  });

  it('encodes nothing as an empty buffer', () => {
    expect(encodePcm([]).byteLength).toBe(0);
  });
});
