import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { openDb } from '../storage/index.ts';
import type { Take } from './take.ts';
import { createIndexedDbTakeStore, TakeStoreError } from './takeStore.ts';

let counter = 0;
const uniqueName = () => `grajek-take-test-${Date.now()}-${(counter += 1)}`;
const storeOn = (name: string) => createIndexedDbTakeStore((onClose) => openDb({ name, onClose }));

function take(id: string, createdAt: string): Take {
  return {
    id,
    createdAt,
    day: createdAt.slice(0, 10),
    instrument: 'Gitara',
    base: { kind: 'backing', pieceId: 'wlazl-kotek', styleId: 'pop', bpm: 100, key: 0 },
    durationMs: 5000,
    sampleRate: 48000,
    alignMs: 80,
  };
}

const pcm = (...values: number[]) => Int16Array.from(values).buffer;

interface TxLike {
  done: Promise<void>;
  abort(): void;
  objectStore(name: string): unknown;
}

describe('createIndexedDbTakeStore', () => {
  it('lists nothing at first', async () => {
    expect(await storeOn(uniqueName()).list()).toEqual([]);
  });

  it('saves, lists newest first without audio, loads the audio and survives a fresh store', async () => {
    const name = uniqueName();
    const store = storeOn(name);
    await store.save(take('a', '2026-12-01T10:00:00.000Z'), pcm(1, 2, 3));
    await store.save(take('c', '2026-12-03T10:00:00.000Z'), pcm(7, 8));
    await store.save(take('b', '2026-12-02T10:00:00.000Z'), pcm(4, 5, 6));

    const fresh = storeOn(name);
    const list = await fresh.list();
    expect(list.map((t) => t.id)).toEqual(['c', 'b', 'a']);
    expect(list[0]).not.toHaveProperty('pcm');
    expect(Array.from(new Int16Array((await fresh.loadAudio('b'))!))).toEqual([4, 5, 6]);
    expect(await fresh.loadAudio('missing')).toBeNull();
  });

  it('removes the metadata and the audio together', async () => {
    const name = uniqueName();
    const store = storeOn(name);
    await store.save(take('a', '2026-12-01T10:00:00.000Z'), pcm(1, 2));
    await store.remove('a');
    expect(await store.list()).toEqual([]);
    expect(await store.loadAudio('a')).toBeNull();
    const db = await openDb({ name });
    expect(await db.count('takeAudio')).toBe(0);
    db.close();
  });

  it('rejects invalid input and writes nothing', async () => {
    const store = storeOn(uniqueName());
    await expect(store.save(take('', '2026-12-01T10:00:00.000Z'), pcm(1, 2))).rejects.toBeInstanceOf(TakeStoreError);
    await expect(store.save(take('a', '2026-12-01T10:00:00.000Z'), new ArrayBuffer(0))).rejects.toBeInstanceOf(
      TakeStoreError,
    );
    await expect(
      store.save({ ...take('a', '2026-12-01T10:00:00.000Z'), day: 'x' }, pcm(1, 2)),
    ).rejects.toBeInstanceOf(TakeStoreError);
    expect(await store.list()).toEqual([]);
  });

  it('writes both stores in one transaction', async () => {
    const name = uniqueName();
    const spied: string[][] = [];
    const store = createIndexedDbTakeStore(async (onClose) => {
      const db = await openDb({ name, onClose });
      const original = db.transaction.bind(db) as (...args: unknown[]) => unknown;
      (db as unknown as { transaction: unknown }).transaction = (stores: unknown, mode: unknown) => {
        if (mode === 'readwrite') spied.push([stores].flat() as string[]);
        return original(stores, mode);
      };
      return db;
    });
    await store.save(take('a', '2026-12-01T10:00:00.000Z'), pcm(1, 2));
    expect(spied).toEqual([['takes', 'takeAudio']]);
  });

  it('leaves no metadata row when the audio write fails', async () => {
    const name = uniqueName();
    const store = createIndexedDbTakeStore(async (onClose) => {
      const db = await openDb({ name, onClose });
      const original = db.transaction.bind(db) as (...args: unknown[]) => TxLike;
      (db as unknown as { transaction: unknown }).transaction = (stores: unknown, mode: unknown) => {
        const tx = original(stores, mode);
        return {
          done: tx.done,
          abort: () => tx.abort(),
          objectStore: (n: string) =>
            n === 'takeAudio'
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
    await expect(store.save(take('a', '2026-12-01T10:00:00.000Z'), pcm(1, 2))).rejects.toThrow();
    expect(await storeOn(name).list()).toEqual([]);
  });
});
