/**
 * The whole way of a sheet music photo on the emulators: `api` → Storage and
 * Firestore → `readSheetMusic` → a fake reader → the result; and that nobody
 * reaches Storage or Firestore around the functions.
 * Run through `pnpm test:emulators`.
 */
import { randomUUID } from 'node:crypto';
import { createServer, type Server } from 'node:http';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const PROJECT = 'demo-grajek';
const FUNCTIONS_HOST = process.env.FUNCTIONS_EMULATOR_HOST ?? '127.0.0.1:5001';
const FIRESTORE_HOST = process.env.FIRESTORE_EMULATOR_HOST ?? '127.0.0.1:8080';
const STORAGE_HOST = process.env.FIREBASE_STORAGE_EMULATOR_HOST ?? '127.0.0.1:9199';
const API = `http://${FUNCTIONS_HOST}/${PROJECT}/europe-central2/api/nuty`;
const DOCS = `http://${FIRESTORE_HOST}/v1/projects/${PROJECT}/databases/(default)/documents`;
/** The default bucket the emulator gives a demo project. */
const BUCKET = `${PROJECT}.appspot.com`;
const OWNER = { Authorization: 'Bearer owner' };
/** NUTY_READER_URL in .env.demo-grajek. */
const READER_PORT = 8791;

let reader: Server;
/** What the reader got, and the photos stored at that moment. */
const received: Array<{ body: string; stored: string[] }> = [];
/** Lets the reader answer the photo `slow photo`. */
let releaseSlow = () => {};
const slow = new Promise<void>((resolve) => {
  releaseSlow = resolve;
});

async function storedPhotos(): Promise<string[]> {
  const response = await fetch(`http://${STORAGE_HOST}/storage/v1/b/${BUCKET}/o`, { headers: OWNER });
  const list = (await response.json()) as { items?: Array<{ name: string }> };
  return (list.items ?? []).map((item) => item.name);
}

beforeAll(async () => {
  reader = createServer((req, res) => {
    const chunks: Buffer[] = [];
    req.on('data', (chunk: Buffer) => chunks.push(chunk));
    req.on('end', async () => {
      const body = Buffer.concat(chunks).toString();
      received.push({ body, stored: await storedPhotos() });
      if (body === 'slow photo') {
        await slow;
        res.end('<old/>');
      } else if (body === 'blank page') {
        res.writeHead(422).end('{"error":"no-notes"}');
      } else {
        res.end('<score-partwise/>');
      }
    });
  });
  await new Promise<void>((resolve) => reader.listen(READER_PORT, '127.0.0.1', resolve));
});

afterAll(() => void reader.close());

const put = (id: string, body: string) =>
  fetch(`${API}/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'image/jpeg', 'X-Device-Id': randomUUID() },
    body,
  });

async function until(ready: () => boolean): Promise<void> {
  for (let i = 0; i < 80 && !ready(); i += 1) {
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  expect(ready()).toBe(true);
}

async function outcome(id: string): Promise<unknown> {
  for (let i = 0; i < 80; i += 1) {
    const state = (await (await fetch(`${API}/${id}`)).json()) as { status: string };
    if (state.status !== 'pending') return state;
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error('still pending');
}

describe('sheet music photos on the emulators', () => {
  it('reads a photo and deletes it', async () => {
    const id = randomUUID();
    expect((await put(id, 'photo of notes')).status).toBe(202);
    expect(await outcome(id)).toEqual({ status: 'done', musicxml: '<score-partwise/>' });
    expect(received.at(-1)).toEqual({
      body: 'photo of notes',
      stored: [expect.stringMatching(new RegExp(`^nuty/${id}/`))],
    });
    expect(await storedPhotos()).toEqual([]);

    expect((await fetch(`${API}/${id}`, { method: 'DELETE' })).status).toBe(204);
    expect((await fetch(`${API}/${id}`)).status).toBe(404);
    expect((await fetch(`${DOCS}/nutyReads/${id}`, { headers: OWNER })).status).toBe(404);
  });

  it('says when a photo shows no notes, and deletes it too', async () => {
    const id = randomUUID();
    await put(id, 'blank page');
    expect(await outcome(id)).toEqual({ status: 'failed', reason: 'no-notes' });
    expect(await storedPhotos()).toEqual([]);
  });

  it('starts one read for parallel retries of one photo', async () => {
    const id = randomUUID();
    const before = received.length;
    const bodies = ['first photo', 'second photo', 'third photo'];
    const answers = await Promise.all(bodies.map((body) => put(id, body)));
    expect(answers.map((res) => res.status)).toEqual([202, 202, 202]);
    expect(await outcome(id)).toEqual({ status: 'done', musicxml: '<score-partwise/>' });
    expect(received.slice(before)).toHaveLength(1);
    expect(await storedPhotos()).toEqual([]);
  });

  it('drops the answer of a read that was deleted and sent again', async () => {
    const id = randomUUID();
    const before = received.length;
    await put(id, 'slow photo');
    await until(() => received.length > before);
    expect((await fetch(`${API}/${id}`, { method: 'DELETE' })).status).toBe(204);
    expect((await put(id, 'photo of notes')).status).toBe(202);
    // Released only now: the emulator may queue the new read behind the old one.
    releaseSlow();
    expect(await outcome(id)).toEqual({ status: 'done', musicxml: '<score-partwise/>' });
    // Time for the old read to try to store its answer, should it finish last.
    await new Promise((resolve) => setTimeout(resolve, 2_000));
    expect(await outcome(id)).toEqual({ status: 'done', musicxml: '<score-partwise/>' });
    expect(await storedPhotos()).toEqual([]);
  });

  it('closes Storage and Firestore to everybody but the functions', async () => {
    const id = randomUUID();
    await put(id, 'photo of notes');
    await outcome(id);
    expect((await fetch(`${DOCS}/nutyReads/${id}`)).status).toBe(403);
    const objects = `http://${STORAGE_HOST}/v0/b/${BUCKET}/o`;
    expect((await fetch(`${objects}/${encodeURIComponent(`nuty/${id}/x`)}`)).status).toBe(403);
    const upload = await fetch(`${objects}?name=${encodeURIComponent('nuty/x')}`, {
      method: 'POST',
      headers: { 'Content-Type': 'image/jpeg' },
      body: 'x',
    });
    expect(upload.status).toBe(403);
    expect(await storedPhotos()).toEqual([]);
  });
});
