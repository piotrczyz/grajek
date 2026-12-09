import { describe, expect, it, vi } from 'vitest';
import { importTrack, type ImportDeps } from './importTrack.ts';
import { MAX_TRACK_BYTES } from './track.ts';

function fileOf(size: number, name = 'Sto lat.mp3', type = 'audio/mpeg') {
  const file = new File([new Uint8Array(Math.min(size, 16)).fill(1)], name, { type });
  Object.defineProperty(file, 'size', { value: size });
  return file;
}

function deps(overrides: Partial<ImportDeps> = {}): ImportDeps & {
  decode: ReturnType<typeof vi.fn>;
  store: { save: ReturnType<typeof vi.fn> };
} {
  return {
    decode: vi.fn(async () => ({ duration: 20 })),
    store: { save: vi.fn(async () => {}) },
    newId: () => 'id-1',
    now: () => new Date('2026-12-08T10:00:00.000Z'),
    ...overrides,
  } as never;
}

describe('importTrack', () => {
  it('stores a readable track and returns it', async () => {
    const d = deps();
    const result = await importTrack(fileOf(100), d);
    expect(result).toEqual({
      ok: true,
      track: {
        id: 'id-1',
        title: 'Sto lat',
        importedAt: '2026-12-08T10:00:00.000Z',
        durationMs: 20_000,
        mimeType: 'audio/mpeg',
      },
    });
    expect(d.store.save).toHaveBeenCalledTimes(1);
    const [track, bytes] = d.store.save.mock.calls[0];
    expect(track.id).toBe('id-1');
    expect(bytes).toBeInstanceOf(ArrayBuffer);
  });

  it('does not decode a file that is too big', async () => {
    const d = deps();
    expect(await importTrack(fileOf(MAX_TRACK_BYTES + 1), d)).toEqual({ ok: false, reason: 'too-big' });
    expect(d.decode).not.toHaveBeenCalled();
    expect(d.store.save).not.toHaveBeenCalled();
  });

  it('reports a file that cannot be decoded as unreadable and stores nothing', async () => {
    const d = deps({ decode: vi.fn(async () => Promise.reject(new Error('bad'))) });
    expect(await importTrack(fileOf(100), d)).toEqual({ ok: false, reason: 'unreadable' });
    expect(d.store.save).not.toHaveBeenCalled();
  });

  it('reports a track that is too long or too short before saving', async () => {
    const long = deps({ decode: vi.fn(async () => ({ duration: 301 })) });
    expect(await importTrack(fileOf(100), long)).toEqual({ ok: false, reason: 'too-long' });
    expect(long.store.save).not.toHaveBeenCalled();

    const short = deps({ decode: vi.fn(async () => ({ duration: 1.5 })) });
    expect(await importTrack(fileOf(100), short)).toEqual({ ok: false, reason: 'too-short' });
    expect(short.store.save).not.toHaveBeenCalled();
  });

  it('reports a failed save', async () => {
    const d = deps({ store: { save: vi.fn(async () => Promise.reject(new Error('quota'))) } });
    expect(await importTrack(fileOf(100), d)).toEqual({ ok: false, reason: 'save-failed' });
  });

  it('decodes a copy, so the stored bytes survive a decoder that detaches its input', async () => {
    const d = deps({
      decode: vi.fn(async (bytes: ArrayBuffer) => {
        structuredClone(bytes, { transfer: [bytes] });
        return { duration: 20 };
      }),
    });
    const result = await importTrack(fileOf(16), d);
    expect(result.ok).toBe(true);
    const [, stored] = d.store.save.mock.calls[0];
    expect((stored as ArrayBuffer).byteLength).toBe(16);
  });
});
