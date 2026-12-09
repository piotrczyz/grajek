import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { openDb } from '../storage/index.ts';
import type { Take } from './take.ts';
import type { Track } from './track.ts';
import { createIndexedDbTakeStore } from './takeStore.ts';
import { createIndexedDbTrackStore, TrackStoreError } from './trackStore.ts';

let counter = 0;
const uniqueName = () => `grajek-track-test-${Date.now()}-${(counter += 1)}`;
const open = (name: string) => (onClose?: () => void) => openDb({ name, onClose });
const trackStoreOn = (name: string) => createIndexedDbTrackStore(open(name));
const takeStoreOn = (name: string) => createIndexedDbTakeStore(open(name));

function track(id: string, importedAt: string): Track {
  return { id, title: `Nagranie ${id}`, importedAt, durationMs: 20_000, mimeType: 'audio/mpeg' };
}

function takeOver(id: string, base: Take['base']): Take {
  return {
    id,
    createdAt: '2026-12-02T10:00:00.000Z',
    day: '2026-12-02',
    instrument: 'Gitara',
    base,
    durationMs: 5000,
    sampleRate: 48000,
    alignMs: 80,
  };
}

const bytes = (...values: number[]) => Uint8Array.from(values).buffer;
const pcm = (...values: number[]) => Int16Array.from(values).buffer;

interface TxLike {
  done: Promise<void>;
  abort(): void;
  objectStore(name: string): unknown;
}

describe('createIndexedDbTrackStore', () => {
  it('lists nothing at first', async () => {
    expect(await trackStoreOn(uniqueName()).list()).toEqual([]);
  });

  it('saves, lists newest first, loads the bytes and survives a fresh store', async () => {
    const name = uniqueName();
    const store = trackStoreOn(name);
    await store.save(track('a', '2026-12-01T10:00:00.000Z'), bytes(1, 2, 3));
    await store.save(track('c', '2026-12-03T10:00:00.000Z'), bytes(7, 8));
    await store.save(track('b', '2026-12-02T10:00:00.000Z'), bytes(4, 5, 6));

    const fresh = trackStoreOn(name);
    const list = await fresh.list();
    expect(list.map((t) => t.id)).toEqual(['c', 'b', 'a']);
    expect(Array.from(new Uint8Array((await fresh.loadAudio('b'))!))).toEqual([4, 5, 6]);
    expect(await fresh.loadAudio('missing')).toBeNull();
  });

  it('rejects invalid input and writes nothing', async () => {
    const store = trackStoreOn(uniqueName());
    await expect(store.save(track('', '2026-12-01T10:00:00.000Z'), bytes(1))).rejects.toBeInstanceOf(TrackStoreError);
    await expect(store.save(track('a', '2026-12-01T10:00:00.000Z'), new ArrayBuffer(0))).rejects.toBeInstanceOf(
      TrackStoreError,
    );
    await expect(store.save({ ...track('a', 'nope'), importedAt: 'nope' }, bytes(1))).rejects.toBeInstanceOf(
      TrackStoreError,
    );
    expect(await store.list()).toEqual([]);
  });

  it('leaves no metadata row when the audio write fails', async () => {
    const name = uniqueName();
    const store = createIndexedDbTrackStore(async (onClose) => {
      const db = await openDb({ name, onClose });
      const original = db.transaction.bind(db) as (...args: unknown[]) => TxLike;
      (db as unknown as { transaction: unknown }).transaction = (stores: unknown, mode: unknown) => {
        const tx = original(stores, mode);
        return {
          done: tx.done,
          abort: () => tx.abort(),
          objectStore: (n: string) =>
            n === 'trackAudio'
              ? {
                  put: () => {
                    tx.abort();
                    return Promise.reject(new DOMException('full', 'QuotaExceededError'));
                  },
                }
              : tx.objectStore(n),
        };
      };
      return db;
    });
    await expect(store.save(track('a', '2026-12-01T10:00:00.000Z'), bytes(1, 2))).rejects.toThrow();
    expect(await trackStoreOn(name).list()).toEqual([]);
  });

  it('removes the track, its audio, the takes recorded over it and their audio, and keeps other takes', async () => {
    const name = uniqueName();
    const tracks = trackStoreOn(name);
    const takes = takeStoreOn(name);
    await tracks.save(track('k1', '2026-12-01T10:00:00.000Z'), bytes(1, 2));
    await tracks.save(track('k2', '2026-12-02T10:00:00.000Z'), bytes(3, 4));
    await takes.save(takeOver('t1', { kind: 'track', trackId: 'k1', title: 'Nagranie k1' }), pcm(1, 2));
    await takes.save(takeOver('t2', { kind: 'track', trackId: 'k1', title: 'Nagranie k1' }), pcm(3, 4));
    await takes.save(takeOver('t3', { kind: 'track', trackId: 'k2', title: 'Nagranie k2' }), pcm(5, 6));
    await takes.save(
      takeOver('t4', { kind: 'backing', pieceId: 'wlazl-kotek', styleId: 'pop', bpm: 100, key: 0 }),
      pcm(7, 8),
    );

    await tracks.remove('k1');

    expect((await tracks.list()).map((t) => t.id)).toEqual(['k2']);
    expect(await tracks.loadAudio('k1')).toBeNull();
    expect((await takes.list()).map((t) => t.id).sort()).toEqual(['t3', 't4']);
    expect(await takes.loadAudio('t1')).toBeNull();
    expect(await takes.loadAudio('t2')).toBeNull();
    expect(await takes.loadAudio('t3')).not.toBeNull();
    const db = await openDb({ name });
    expect(await db.count('takeAudio')).toBe(2);
    expect(await db.count('trackAudio')).toBe(1);
    db.close();
  });
});
