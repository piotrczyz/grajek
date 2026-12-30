/**
 * Sends one photo of sheet music to our server and waits for its MusicXML
 * (`/api/nuty`, ADR 0008). The server deletes the photo right after reading;
 * the result is deleted here as soon as it arrives.
 */
import { getOrCreateDeviceId } from '../push/device-id.ts';
import { apiBase } from '../push/api.ts';

export const READ_ERRORS = [
  'offline', 'unavailable', 'busy', 'too-large', 'bad-image', 'no-notes', 'too-long', 'failed',
] as const;
export type ReadErrorKind = (typeof READ_ERRORS)[number];

export class ReadError extends Error {
  readonly kind: ReadErrorKind;
  constructor(kind: ReadErrorKind) {
    super(kind);
    this.name = 'ReadError';
    this.kind = kind;
  }
}

/** Long side of the sent photo: enough for the reader, small enough for mobile data. */
const MAX_SIDE = 2500;
const POLL_MS = 2000;
/** The server may have to wake up first. */
const GIVE_UP_MS = 150_000;

/** A smaller JPEG drawn anew, so the place and time stored in the file stay on the phone. */
export async function preparePhoto(file: Blob): Promise<Blob> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch {
    throw new ReadError('bad-image');
  }
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const context = canvas.getContext('2d');
  if (!context) throw new ReadError('failed');
  context.fillStyle = '#fff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const photo = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.9));
  if (!photo) throw new ReadError('failed');
  return photo;
}

const PUT_ERRORS: Record<number, ReadErrorKind> = { 400: 'bad-image', 413: 'too-large', 415: 'bad-image', 429: 'busy' };

function wait(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const stop = () => {
      clearTimeout(timer);
      reject(signal.reason);
    };
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', stop);
      resolve();
    }, ms);
    signal.addEventListener('abort', stop, { once: true });
  });
}

/** Resolves with MusicXML; rejects with a ReadError, or with the signal's reason when stopped. */
export async function readPhoto(photo: Blob, signal: AbortSignal): Promise<string> {
  const url = `${apiBase()}/nuty/${crypto.randomUUID()}`;
  const deviceId = await getOrCreateDeviceId();
  const forget = () => void fetch(url, { method: 'DELETE', keepalive: true }).catch(() => {});

  let sent: Response;
  try {
    sent = await fetch(url, {
      method: 'PUT',
      headers: { 'Content-Type': photo.type, 'X-Device-Id': deviceId },
      body: photo,
      signal,
    });
  } catch {
    forget();
    signal.throwIfAborted();
    throw new ReadError('offline');
  }
  if (sent.status !== 202) throw new ReadError(PUT_ERRORS[sent.status] ?? 'unavailable');

  const giveUpAt = Date.now() + GIVE_UP_MS;
  try {
    while (Date.now() < giveUpAt) {
      await wait(POLL_MS, signal);
      const answer = await fetch(url, { cache: 'no-store', signal }).catch(() => null);
      signal.throwIfAborted();
      // A short break in the connection: ask again.
      if (!answer || answer.status >= 500) continue;
      if (!answer.ok) throw new ReadError('failed');
      const body = (await answer.json()) as { status?: string; musicxml?: string; reason?: string };
      if (body.status === 'done' && body.musicxml) return body.musicxml;
      if (body.status === 'failed') {
        const known = READ_ERRORS.find((kind) => kind === body.reason);
        throw new ReadError(known ?? 'failed');
      }
    }
    throw new ReadError('failed');
  } finally {
    forget();
  }
}
