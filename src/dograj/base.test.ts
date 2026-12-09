import { describe, expect, it, vi } from 'vitest';
import { countInMsOf, prepareBase, type BaseContext } from './base.ts';
import type { BackingBase, TrackBase } from './take.ts';
import { TRACK_LEAD_MS } from './track.ts';

const backing: BackingBase = { kind: 'backing', pieceId: 'wlazl-kotek', styleId: 'pop', bpm: 120, key: 0 };
const track: TrackBase = { kind: 'track', trackId: 'k1', title: 'Sto lat' };

function fakeBuffer(channels: number[][], sampleRate: number) {
  const data = channels.map((c) => Float32Array.from(c));
  return {
    numberOfChannels: data.length,
    length: data[0].length,
    sampleRate,
    getChannelData: (i: number) => data[i],
  } as unknown as AudioBuffer;
}

function fakeCtx(decoded: AudioBuffer) {
  const created: AudioBuffer[] = [];
  const decodeAudioData = vi.fn(async (bytes: ArrayBuffer) => {
    void bytes;
    return decoded;
  });
  const ctx = {
    decodeAudioData,
    createBuffer: (channels: number, length: number, sampleRate: number) => {
      const buffer = fakeBuffer(
        Array.from({ length: channels }, () => new Array<number>(length).fill(0)),
        sampleRate,
      );
      created.push(buffer);
      return buffer;
    },
  } as unknown as BaseContext;
  return { ctx, created, decodeAudioData };
}

describe('countInMsOf', () => {
  it('is the count-in bar for a backing and the silent lead for a track', () => {
    expect(countInMsOf(backing)).toBe(2000); // 4 beats at 120 BPM
    expect(countInMsOf(track)).toBe(TRACK_LEAD_MS);
  });
});

describe('prepareBase', () => {
  it('delegates a backing to the render', async () => {
    const rendered = { buffer: fakeBuffer([[0]], 8000), countInMs: 1234 };
    const render = vi.fn(async () => rendered);
    const { ctx } = fakeCtx(fakeBuffer([[0]], 8000));
    const prepared = await prepareBase(backing, { ctx, sampleRate: 48000, render });
    expect(render).toHaveBeenCalledWith(backing, { sampleRate: 48000 });
    expect(prepared).toBe(rendered);
  });

  it('puts the silent lead before the decoded track, keeps its channels and uses the lead as count-in', async () => {
    const decoded = fakeBuffer(
      [
        [0.1, 0.2, 0.3],
        [0.4, 0.5, 0.6],
      ],
      1000,
    );
    const { ctx, created } = fakeCtx(decoded);
    const bytes = new Uint8Array([1, 2, 3]).buffer;
    const trackStore = { loadAudio: vi.fn(async () => bytes) };

    const prepared = await prepareBase(track, { ctx, sampleRate: 1000, trackStore });

    expect(trackStore.loadAudio).toHaveBeenCalledWith('k1');
    expect(prepared.countInMs).toBe(TRACK_LEAD_MS);
    const buffer = prepared.buffer;
    expect(created).toEqual([buffer]);
    expect(buffer.numberOfChannels).toBe(2);
    expect(buffer.length).toBe(2000 + 3);
    const lead = Array.from(buffer.getChannelData(0).slice(0, 2000));
    expect(lead.every((v) => v === 0)).toBe(true);
    expect(Array.from(buffer.getChannelData(0).slice(2000)).map((v) => Math.round(v * 10))).toEqual([1, 2, 3]);
    expect(Array.from(buffer.getChannelData(1).slice(2000)).map((v) => Math.round(v * 10))).toEqual([4, 5, 6]);
  });

  it('decodes a copy of the stored bytes', async () => {
    const { ctx, decodeAudioData } = fakeCtx(fakeBuffer([[0.1]], 1000));
    const bytes = new Uint8Array([1, 2, 3]).buffer;
    await prepareBase(track, { ctx, sampleRate: 1000, trackStore: { loadAudio: async () => bytes } });
    expect(decodeAudioData.mock.calls[0][0]).not.toBe(bytes);
  });

  it('rejects when the track is missing or cannot be decoded', async () => {
    const { ctx } = fakeCtx(fakeBuffer([[0.1]], 1000));
    await expect(
      prepareBase(track, { ctx, sampleRate: 1000, trackStore: { loadAudio: async () => null } }),
    ).rejects.toThrow();
    const failing = {
      ...ctx,
      decodeAudioData: vi.fn(async () => Promise.reject(new Error('bad'))),
    } as unknown as BaseContext;
    await expect(
      prepareBase(track, { ctx: failing, sampleRate: 1000, trackStore: { loadAudio: async () => new ArrayBuffer(3) } }),
    ).rejects.toThrow();
  });
});
