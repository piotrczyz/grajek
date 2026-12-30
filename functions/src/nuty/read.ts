import type { DocumentData } from 'firebase-admin/firestore';
import { UPLOADING, type NutyStore, type ReadState } from './store.js';

/** Takes a photo, returns the outcome; throws when the reader cannot be reached. */
export type Reader = (photo: Buffer) => Promise<ReadState>;

/** Leaves the function (120 s) time to store the outcome and delete the photo. */
const READ_TIMEOUT_MS = 100_000;
/** Firestore refuses documents over 1 MiB. */
const MAX_XML_BYTES = 900_000;

/** Reasons of the reader that the phone may show; everything else is `failed`. */
const REASONS = ['no-notes', 'bad-image'];

export function isLocal(url: string): boolean {
  return ['localhost', '127.0.0.1'].includes(new URL(url).hostname);
}

/** The function's own Google identity token; the reader accepts no other caller. */
async function identityToken(audience: string): Promise<string> {
  const response = await fetch(
    'http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/identity' +
      `?audience=${encodeURIComponent(audience)}`,
    { headers: { 'Metadata-Flavor': 'Google' } },
  );
  if (!response.ok) {
    throw new Error(`identity token: HTTP ${response.status}`);
  }
  return response.text();
}

export function createHttpReader(
  baseUrl: () => string,
  getToken: (audience: string) => Promise<string> = identityToken,
): Reader {
  return async (photo) => {
    const base = new URL(baseUrl()).origin;
    const headers: Record<string, string> = { 'Content-Type': 'application/octet-stream' };
    if (!isLocal(base)) {
      headers.Authorization = `Bearer ${await getToken(base)}`;
    }
    const response = await fetch(`${base}/odczyt`, {
      method: 'POST',
      headers,
      body: new Uint8Array(photo),
      signal: AbortSignal.timeout(READ_TIMEOUT_MS),
    });
    if (response.ok) {
      const musicxml = await response.text();
      return Buffer.byteLength(musicxml) > MAX_XML_BYTES
        ? { status: 'failed', reason: 'too-long' }
        : { status: 'done', musicxml };
    }
    const body = (await response.json().catch(() => null)) as { error?: unknown } | null;
    const reason = String(body?.error);
    if (REASONS.includes(reason)) {
      return { status: 'failed', reason };
    }
    throw new Error(`reader: HTTP ${response.status}`);
  };
}

/**
 * The generation to read when this write of a read says its photo is saved
 * (`uploading` became `pending`); `null` for every other write.
 */
export function generationToRead(before?: DocumentData, after?: DocumentData): string | null {
  const saved = before?.status === UPLOADING && after?.status === 'pending';
  return saved ? (after.generation as string) : null;
}

/** Reads one stored photo. The photo is deleted whatever happens. */
export async function runRead(
  id: string,
  generation: string,
  deps: { store: NutyStore; reader: Reader; onError?: (error: unknown) => void },
): Promise<void> {
  const { store, reader } = deps;
  let state: ReadState;
  try {
    state = await reader(await store.photo(id, generation));
  } catch (error) {
    deps.onError?.(error);
    state = { status: 'failed', reason: 'failed' };
  } finally {
    await store.deletePhoto(id, generation);
  }
  await store.finish(id, generation, state);
}
