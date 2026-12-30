import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { readPhoto } from './readPhoto.ts';

const photo = new Blob(['x'], { type: 'image/jpeg' });
const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status });
const fetchMock = vi.fn<typeof fetch>();
const methods = () => fetchMock.mock.calls.map(([, init]) => init?.method ?? 'GET');

/** Answers PUT, then each GET in turn, then DELETE. */
function answers(put: () => Response | Promise<Response>, ...gets: (() => Response | Promise<Response>)[]) {
  fetchMock.mockImplementation(async (_url, init) => {
    if (init?.method === 'PUT') return put();
    if (init?.method === 'DELETE') return new Response(null, { status: 204 });
    return (gets.length > 1 ? gets.shift() : gets[0])!();
  });
}
/** Runs a read with the waiting between questions skipped. */
async function read(signal = new AbortController().signal): Promise<string> {
  let settled = false;
  const result = readPhoto(photo, signal).finally(() => (settled = true));
  result.catch(() => {});
  while (!settled) await vi.advanceTimersByTimeAsync(500);
  return result;
}
const accepted = () => json(202, {});
const offline = () => Promise.reject(new TypeError('offline'));

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] });
  vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  fetchMock.mockReset();
});

describe('readPhoto', () => {
  it('sends the photo, waits through a lost connection, and forgets the result on the server', async () => {
    answers(accepted, () => json(200, { status: 'pending' }), offline, () => json(200, { status: 'done', musicxml: '<x/>' }));
    await expect(read()).resolves.toBe('<x/>');
    expect(methods()).toEqual(['PUT', 'GET', 'GET', 'GET', 'DELETE']);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toMatch(/^\/api\/nuty\/[0-9a-f-]{36}$/);
    expect(init?.headers).toMatchObject({ 'Content-Type': 'image/jpeg', 'X-Device-Id': expect.any(String) });
  });

  it.each([
    [503, 'unavailable'], [404, 'unavailable'], [200, 'unavailable'], [429, 'busy'], [413, 'too-large'], [415, 'bad-image'],
  ])('turns a refusal %i into %s', async (status, kind) => {
    answers(() => json(status, {}));
    await expect(read()).rejects.toMatchObject({ kind });
  });

  it('says when there is no connection, no notes, or the photo is gone', async () => {
    answers(offline);
    await expect(read()).rejects.toMatchObject({ kind: 'offline' });
    answers(accepted, () => json(200, { status: 'failed', reason: 'no-notes' }));
    await expect(read()).rejects.toMatchObject({ kind: 'no-notes' });
    answers(accepted, () => json(404, {}));
    await expect(read()).rejects.toMatchObject({ kind: 'failed' });
  });

  it('stops when cancelled and deletes the photo', async () => {
    answers(accepted, () => json(200, { status: 'pending' }));
    const abort = new AbortController();
    const result = read(abort.signal);
    setTimeout(() => abort.abort(), 1500);
    await expect(result).rejects.toMatchObject({ name: 'AbortError' });
    expect(methods().at(-1)).toBe('DELETE');
  });
});
