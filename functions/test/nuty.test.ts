import { createServer, type RequestListener, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { randomUUID } from 'node:crypto';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { HttpRequest } from '../src/http.js';
import {
  createNutyHandler,
  DEVICE_LIMIT,
  MAX_PHOTO_BYTES,
  STALE_MS,
  TOTAL_KEY,
  TOTAL_LIMIT,
} from '../src/nuty/handler.js';
import { createHttpReader, generationToRead, runRead, type Reader } from '../src/nuty/read.js';
import type { NutyStore, StoredRead } from '../src/nuty/store.js';
import { createResponse } from './fakes.js';

const NOW = new Date('2026-12-30T12:00:00Z');

function createFakeStore() {
  const reads = new Map<string, StoredRead>();
  const generations = new Map<string, string>();
  /** Photos by `id/generation`. */
  const photos = new Map<string, Buffer>();
  const hits = new Map<string, number>();
  const store: NutyStore = {
    get: async (id) => reads.get(id) ?? null,
    // Atomic like the transaction: nothing is awaited between the check and the writes.
    reserve: async (id, limits, now) => {
      if (reads.has(id)) return { status: 'exists' };
      if (limits.some(({ key, limit }) => (hits.get(key) ?? 0) >= limit)) {
        return { status: 'limited', retryAfterSec: 60 };
      }
      for (const { key } of limits) hits.set(key, (hits.get(key) ?? 0) + 1);
      const generation = randomUUID();
      generations.set(id, generation);
      reads.set(id, { status: 'pending', createdAt: now });
      return { status: 'reserved', generation };
    },
    start: async (id, generation, photo) => void photos.set(`${id}/${generation}`, photo),
    photo: async (id, generation) => {
      const photo = photos.get(`${id}/${generation}`);
      if (!photo) throw new Error('no photo');
      return photo;
    },
    finish: async (id, generation, state) => {
      const read = reads.get(id);
      if (read && generations.get(id) === generation) reads.set(id, { ...state, createdAt: read.createdAt });
    },
    deletePhoto: async (id, generation) => void photos.delete(`${id}/${generation}`),
    remove: async (id) => {
      reads.delete(id);
      photos.delete(`${id}/${generations.get(id)}`);
      generations.delete(id);
    },
  };
  /** The stored photos of one id. */
  const photosOf = (id: string) =>
    [...photos].filter(([key]) => key.startsWith(`${id}/`)).map(([, photo]) => photo.toString());
  return { store, reads, generations, photos, photosOf, hits };
}

function setup({ enabled = true, now = NOW } = {}) {
  const fake = createFakeStore();
  const handle = createNutyHandler({ store: fake.store, now: () => now, enabled: () => enabled });
  const send = async (method: string, id: string, options: Partial<HttpRequest> = {}) => {
    const res = createResponse();
    await handle({ method, path: `/api/nuty/${id}`, headers: {}, ...options }, res);
    return res;
  };
  const put = (id: string, headers: Record<string, string> = {}, photo = Buffer.from('photo')) =>
    send('PUT', id, {
      headers: { 'content-type': 'image/jpeg', 'x-device-id': randomUUID(), ...headers },
      rawBody: photo,
    });
  return { ...fake, send, put };
}

describe('nuty handler', () => {
  it('accepts a photo and reports it as pending', async () => {
    const { put, send, photosOf } = setup();
    const id = randomUUID();
    expect((await put(id)).statusCode).toBe(202);
    expect(photosOf(id)).toEqual(['photo']);
    const res = await send('GET', id);
    expect(res.body).toEqual({ status: 'pending' });
    expect(res.headers['cache-control']).toBe('no-store');
  });

  it('starts and counts a repeated photo once', async () => {
    const { put, hits, photosOf } = setup();
    const id = randomUUID();
    await put(id);
    expect((await put(id, {}, Buffer.from('second'))).statusCode).toBe(202);
    expect(photosOf(id)).toEqual(['photo']);
    expect(hits.get(TOTAL_KEY)).toBe(1);
  });

  it('lets only one of two parallel retries save its photo', async () => {
    const { put, hits, photosOf } = setup();
    const id = randomUUID();
    const answers = await Promise.all([put(id), put(id, {}, Buffer.from('second'))]);
    expect(answers.map((res) => res.statusCode)).toEqual([202, 202]);
    expect(photosOf(id)).toEqual(['photo']);
    expect(hits.get(TOTAL_KEY)).toBe(1);
  });

  it('refuses photos until the reader is set up', async () => {
    const { put, photos } = setup({ enabled: false });
    expect((await put(randomUUID())).statusCode).toBe(503);
    expect(photos.size).toBe(0);
  });

  it.each([
    ['wrong type', { 'content-type': 'image/gif' }, Buffer.from('x'), 415],
    ['no device id', { 'x-device-id': '' }, Buffer.from('x'), 400],
    ['empty', {}, Buffer.alloc(0), 400],
    ['too large', {}, Buffer.alloc(MAX_PHOTO_BYTES + 1), 413],
  ])('refuses a photo: %s', async (_name, headers, photo, status) => {
    const { put, photos } = setup();
    expect((await put(randomUUID(), headers, photo)).statusCode).toBe(status);
    expect(photos.size).toBe(0);
  });

  it('limits one device and everybody together', async () => {
    const { put, hits, photos } = setup();
    const device = { 'x-device-id': randomUUID() };
    for (let i = 0; i < DEVICE_LIMIT.limit; i += 1) await put(randomUUID(), device);
    const refused = await put(randomUUID(), device);
    expect(refused.statusCode).toBe(429);
    expect(refused.headers['retry-after']).toBe('60');
    expect(photos.size).toBe(DEVICE_LIMIT.limit);

    hits.set(TOTAL_KEY, TOTAL_LIMIT.limit);
    expect((await put(randomUUID())).statusCode).toBe(429);
  });

  it('returns the outcome without internal fields', async () => {
    const { send, reads } = setup();
    const [done, failed] = [randomUUID(), randomUUID()];
    reads.set(done, { status: 'done', musicxml: '<x/>', createdAt: NOW });
    reads.set(failed, { status: 'failed', reason: 'no-notes', createdAt: NOW });
    expect((await send('GET', done)).body).toEqual({ status: 'done', musicxml: '<x/>' });
    expect((await send('GET', failed)).body).toEqual({ status: 'failed', reason: 'no-notes' });
  });

  it('reports a read that was cut off as failed', async () => {
    const { send, reads } = setup();
    const id = randomUUID();
    reads.set(id, { status: 'pending', createdAt: new Date(NOW.getTime() - STALE_MS - 1) });
    expect((await send('GET', id)).body).toEqual({ status: 'failed', reason: 'failed' });
  });

  it('deletes the read and the photo', async () => {
    const { put, send, photos } = setup();
    const id = randomUUID();
    await put(id);
    expect((await send('DELETE', id)).statusCode).toBe(204);
    expect(photos.size).toBe(0);
    expect((await send('GET', id)).statusCode).toBe(404);
  });

  it('refuses other methods, ids and paths', async () => {
    const { send } = setup();
    expect((await send('POST', randomUUID())).statusCode).toBe(405);
    expect((await send('GET', '..')).statusCode).toBe(400);
    expect((await send('GET', `${randomUUID()}/photo`)).statusCode).toBe(404);
  });
});

describe('runRead', () => {
  async function started() {
    const fake = createFakeStore();
    const start = async (photo: string) => {
      const reservation = await fake.store.reserve('a', [], NOW);
      if (reservation.status !== 'reserved') throw new Error(reservation.status);
      await fake.store.start('a', reservation.generation, Buffer.from(photo), 'image/jpeg');
      return reservation.generation;
    };
    return { ...fake, start, generation: await start('photo') };
  }

  async function run(reader: Reader) {
    const fake = await started();
    const onError = vi.fn();
    await runRead('a', fake.generation, { store: fake.store, reader, onError });
    return { ...fake, onError };
  }

  it('stores the notes and deletes the photo', async () => {
    const { reads, photos } = await run(async (photo) => ({ status: 'done', musicxml: `<${photo}/>` }));
    expect(reads.get('a')).toMatchObject({ status: 'done', musicxml: '<photo/>' });
    expect(photos.size).toBe(0);
  });

  it('deletes the photo when the reader fails', async () => {
    const { reads, photos, onError } = await run(async () => {
      throw new Error('down');
    });
    expect(reads.get('a')).toMatchObject({ status: 'failed', reason: 'failed' });
    expect(photos.size).toBe(0);
    expect(onError).toHaveBeenCalledOnce();
  });

  it('leaves a new read alone when an old one ends after DELETE and PUT', async () => {
    const { store, reads, photosOf, start, generation } = await started();
    const reader: Reader = async () => {
      await store.remove('a');
      await start('new photo');
      return { status: 'done', musicxml: '<old/>' };
    };
    await runRead('a', generation, { store, reader });
    expect(reads.get('a')).toEqual({ status: 'pending', createdAt: NOW });
    expect(photosOf('a')).toEqual(['new photo']);
  });
});

describe('generationToRead', () => {
  const doc = (status: string) => ({ status, generation: 'g' });

  it('reads once the photo is saved', () => {
    expect(generationToRead(doc('uploading'), doc('pending'))).toBe('g');
  });

  it.each([
    ['the outcome', doc('pending'), doc('done')],
    ['a repeated write', doc('pending'), doc('pending')],
    ['nothing', undefined, undefined],
  ])('ignores %s', (_name, before, after) => {
    expect(generationToRead(before, after)).toBeNull();
  });
});

describe('createHttpReader', () => {
  let server: Server | undefined;
  afterEach(() => server?.close());

  async function reader(listener: RequestListener) {
    server = createServer(listener);
    await new Promise<void>((resolve) => server?.listen(0, '127.0.0.1', resolve));
    const { port } = server.address() as AddressInfo;
    return createHttpReader(() => `http://127.0.0.1:${port}/`)(Buffer.from('photo'));
  }

  it('returns the MusicXML', async () => {
    expect(await reader((_req, res) => res.end('<x/>'))).toEqual({ status: 'done', musicxml: '<x/>' });
  });

  it('passes on that there are no notes', async () => {
    const state = await reader((_req, res) => res.writeHead(422).end('{"error":"no-notes"}'));
    expect(state).toEqual({ status: 'failed', reason: 'no-notes' });
  });

  it('throws on any other answer', async () => {
    await expect(reader((_req, res) => res.writeHead(403).end('denied'))).rejects.toThrow('HTTP 403');
  });

  it('signs calls to a deployed reader for exactly its address', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('<x/>'));
    try {
      const token = vi.fn(async () => 'token');
      await createHttpReader(() => 'https://nuty.example/', token)(Buffer.from('p'));
      expect(token).toHaveBeenCalledWith('https://nuty.example');
      const [url, init] = fetchMock.mock.calls[0];
      expect(url).toBe('https://nuty.example/odczyt');
      expect(init?.headers).toMatchObject({ Authorization: 'Bearer token' });
    } finally {
      fetchMock.mockRestore();
    }
  });
});
