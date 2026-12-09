import { describe, expect, it } from 'vitest';
import { encodeWav } from './wav.ts';

async function bytesOf(blob: Blob): Promise<DataView> {
  return new DataView(await blob.arrayBuffer());
}

const ascii = (view: DataView, offset: number, length: number) =>
  String.fromCharCode(...Array.from({ length }, (_, i) => view.getUint8(offset + i)));

describe('encodeWav', () => {
  it('writes a 44-byte RIFF header for 16-bit mono PCM', async () => {
    const blob = encodeWav(new Float32Array(100), 22_050);
    expect(blob.type).toBe('audio/wav');
    expect(blob.size).toBe(44 + 200);
    const v = await bytesOf(blob);
    expect(ascii(v, 0, 4)).toBe('RIFF');
    expect(v.getUint32(4, true)).toBe(36 + 200);
    expect(ascii(v, 8, 4)).toBe('WAVE');
    expect(ascii(v, 12, 4)).toBe('fmt ');
    expect(v.getUint32(16, true)).toBe(16);
    expect(v.getUint16(20, true)).toBe(1);
    expect(v.getUint16(22, true)).toBe(1);
    expect(v.getUint32(24, true)).toBe(22_050);
    expect(v.getUint32(28, true)).toBe(44_100);
    expect(v.getUint16(32, true)).toBe(2);
    expect(v.getUint16(34, true)).toBe(16);
    expect(ascii(v, 36, 4)).toBe('data');
    expect(v.getUint32(40, true)).toBe(200);
  });

  it('round-trips samples within 1/32767 and clamps out-of-range ones', async () => {
    const input = Float32Array.from([0, 0.5, -0.5, 0.123456, -1, 1, 2, -3]);
    const v = await bytesOf(encodeWav(input, 22_050));
    const expected = [0, 0.5, -0.5, 0.123456, -1, 1, 1, -1];
    expected.forEach((value, i) => {
      expect(Math.abs(v.getInt16(44 + i * 2, true) / 32767 - value)).toBeLessThanOrEqual(1 / 32767);
    });
  });
});
