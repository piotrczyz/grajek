import { describe, expect, it, vi } from 'vitest';
import type { PreparedBase } from './base.ts';
import { exportFileName, mixdownTake, type MixdownContext } from './mixdown.ts';
import { encodePcm } from './pcm.ts';
import type { BackingBase, Take, TrackBase } from './take.ts';
import { EXPORT_SAMPLE_RATE, TRACK_LEAD_MS } from './track.ts';

const leadFrames = Math.round((TRACK_LEAD_MS / 1000) * EXPORT_SAMPLE_RATE);
const backing: BackingBase = { kind: 'backing', pieceId: 'p', styleId: 's', bpm: 100, key: 0 };
const trackBase: TrackBase = { kind: 'track', trackId: 'k', title: 'Sto lat dla Oli' };

function take(base: Take['base'], over: Partial<Take> = {}): Take {
  return {
    id: 't1',
    createdAt: '2026-12-08T10:00:00.000Z',
    day: '2026-12-08',
    instrument: 'Gitara',
    base,
    durationMs: 1000,
    sampleRate: 8000,
    alignMs: 80,
    ...over,
  };
}

interface Started {
  at: number;
  offset: number | undefined;
}

function harness(baseLength: number) {
  const contexts: { length: number; sampleRate: number; started: Started[] }[] = [];
  const rendered = new Float32Array(1_000_000).map((_, i) => i);
  const createOfflineContext = (length: number, sampleRate: number): MixdownContext => {
    const record = { length, sampleRate, started: [] as Started[] };
    contexts.push(record);
    return {
      sampleRate,
      currentTime: 0,
      destination: {},
      createBuffer: (_c: number, len: number, rate: number) => ({
        length: len,
        sampleRate: rate,
        getChannelData: () => new Float32Array(len),
      }),
      createBufferSource: () => {
        const entry: Started = { at: -1, offset: undefined };
        record.started.push(entry);
        return {
          buffer: null,
          connect: () => {},
          start: (at: number, offset?: number) => {
            entry.at = at;
            entry.offset = offset;
          },
        };
      },
      createGain: () => ({ gain: { value: 1 }, connect: () => {} }),
      decodeAudioData: async () => {
        throw new Error('not used');
      },
      startRendering: async () => ({ getChannelData: () => rendered.slice(0, length) }) as unknown as AudioBuffer,
    } as unknown as MixdownContext;
  };
  const prepare = vi.fn(
    async (): Promise<PreparedBase> => ({
      buffer: { length: baseLength, sampleRate: EXPORT_SAMPLE_RATE } as unknown as AudioBuffer,
      countInMs: 0,
    }),
  );
  return { contexts, createOfflineContext, prepare };
}

describe('mixdownTake', () => {
  const pcm = encodePcm([new Float32Array(8000)]);

  it('renders mono at 22 050 Hz with the base at 0 and the layer starting alignMs into itself', async () => {
    const h = harness(EXPORT_SAMPLE_RATE * 10);
    const out = await mixdownTake(take(backing), pcm, h);

    expect(out.sampleRate).toBe(22_050);
    expect(h.contexts[0]).toMatchObject({ sampleRate: 22_050, length: 1 });
    const render = h.contexts[1];
    expect(render.sampleRate).toBe(22_050);
    expect(render.length).toBe(EXPORT_SAMPLE_RATE * 10);
    expect(render.started).toHaveLength(2);
    expect(render.started[0]).toEqual({ at: 0, offset: undefined });
    expect(render.started[1].at).toBe(0);
    expect(render.started[1].offset).toBeCloseTo(0.08, 6);
  });

  it('keeps the count-in bar of a backing', async () => {
    const h = harness(EXPORT_SAMPLE_RATE * 10);
    const out = await mixdownTake(take(backing), pcm, h);
    expect(out.samples.length).toBe(EXPORT_SAMPLE_RATE * 10);
    expect(out.samples[0]).toBe(0);
  });

  it('skips the silent lead of a track', async () => {
    const h = harness(EXPORT_SAMPLE_RATE * 10);
    const out = await mixdownTake(take(trackBase), pcm, h);
    expect(out.samples.length).toBe(EXPORT_SAMPLE_RATE * 10 - leadFrames);
    expect(out.samples[0]).toBe(leadFrames);
  });

  it('passes the base, the sample rate and the track store to prepare', async () => {
    const h = harness(EXPORT_SAMPLE_RATE * 10);
    const trackStore = { loadAudio: vi.fn() };
    await mixdownTake(take(trackBase), pcm, { ...h, trackStore });
    expect(h.prepare).toHaveBeenCalledWith(trackBase, expect.objectContaining({ sampleRate: 22_050, trackStore }));
  });
});

describe('exportFileName', () => {
  it('is grajek-<day>-<instrument slug>.wav', () => {
    expect(exportFileName(take(backing, { instrument: 'Gitara basowa' }))).toBe('grajek-2026-12-08-gitara-basowa.wav');
    expect(exportFileName(take(backing, { instrument: 'Pianino Łódź' }))).toBe('grajek-2026-12-08-pianino-lodz.wav');
  });

  it('falls back to the track title, then to a fixed word', () => {
    expect(exportFileName(take(trackBase, { instrument: '' }))).toBe('grajek-2026-12-08-sto-lat-dla-oli.wav');
    expect(exportFileName(take(trackBase, { instrument: '!!' }))).toBe('grajek-2026-12-08-sto-lat-dla-oli.wav');
    expect(exportFileName(take(backing, { instrument: '' }))).toBe('grajek-2026-12-08-nagranie.wav');
  });
});
