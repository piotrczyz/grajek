import { describe, expect, it } from 'vitest';
import { createFakeAudioContext, fakeBuffer } from './fakeAudio.ts';
import { layerBuffer, MIX_START_DELAY_S, playMix } from './mixer.ts';

describe('playMix', () => {
  it('starts the base at t0 and each layer alignMs earlier', () => {
    const ctx = createFakeAudioContext();
    ctx.time = 1;
    playMix(ctx, fakeBuffer(), [
      { buffer: fakeBuffer(), alignMs: 100, gain: 1 },
      { buffer: fakeBuffer(), alignMs: 0, gain: 0.5 },
    ]);
    const t0 = 1 + MIX_START_DELAY_S;
    expect(ctx.sources[0].startedAt).toBeCloseTo(t0, 6);
    expect(ctx.sources[1].startedAt).toBeCloseTo(t0 - 0.1, 6);
    expect(ctx.sources[2].startedAt).toBeCloseTo(t0, 6);
    expect(ctx.gains.map((g) => g.gain.value)).toEqual([1, 0.5]);
  });

  it('plays from an offset when the compensation reaches before now', () => {
    const ctx = createFakeAudioContext();
    ctx.time = 0;
    playMix(ctx, fakeBuffer(), [{ buffer: fakeBuffer(), alignMs: 500, gain: 1 }]);
    expect(ctx.sources[1].startedAt).toBe(0);
    expect(ctx.sources[1].startOffset).toBeCloseTo(0.2, 6);
  });

  it('stop is idempotent and resolves ended', async () => {
    const ctx = createFakeAudioContext();
    const mix = playMix(ctx, fakeBuffer(), [{ buffer: fakeBuffer(), alignMs: 0, gain: 1 }]);
    mix.stop();
    mix.stop();
    await mix.ended;
    expect(ctx.sources.map((s) => s.stopped)).toEqual([1, 1]);
  });

  it('resolves ended only when the longest source has ended', async () => {
    const ctx = createFakeAudioContext();
    const mix = playMix(ctx, fakeBuffer(), [{ buffer: fakeBuffer(), alignMs: 0, gain: 1 }]);
    let done = false;
    void mix.ended.then(() => {
      done = true;
    });
    ctx.sources[1].finish();
    await Promise.resolve();
    expect(done).toBe(false);
    ctx.sources[0].finish();
    await mix.ended;
    expect(done).toBe(true);
  });
});

describe('layerBuffer', () => {
  it('copies the samples at their rate', () => {
    const ctx = createFakeAudioContext();
    const buffer = layerBuffer(ctx, Float32Array.from([0.1, 0.2]), 44100);
    expect(buffer.sampleRate).toBe(44100);
    expect(Array.from(buffer.getChannelData(0))).toEqual([Float32Array.from([0.1])[0], Float32Array.from([0.2])[0]]);
  });
});
