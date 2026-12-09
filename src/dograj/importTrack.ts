/**
 * Turns a picked audio file into a stored track, or a reason it cannot be
 * used. The one entry point for loading a recording: the screen calls it, and
 * so could a later share-target slice. Steps run in order: size, decode,
 * length, save.
 */
import { createIndexedDbTrackStore, type TrackStore } from './trackStore.ts';
import { MAX_TRACK_BYTES, MAX_TRACK_MS, MIN_TRACK_MS, trackTitle, type Track } from './track.ts';

export type ImportFailure = 'too-big' | 'unreadable' | 'too-long' | 'too-short' | 'save-failed';

export type ImportResult = { ok: true; track: Track } | { ok: false; reason: ImportFailure };

export interface ImportDeps {
  /** Decodes the bytes and reports the duration in seconds. May detach its input. */
  decode: (bytes: ArrayBuffer) => Promise<{ duration: number }>;
  store: Pick<TrackStore, 'save'>;
  newId: () => string;
  now: () => Date;
}

/** Decodes on an OfflineAudioContext: no user gesture needed. */
export const decodeWithOfflineContext: ImportDeps['decode'] = async (bytes) => {
  const ctx = new OfflineAudioContext(1, 1, 44_100);
  return ctx.decodeAudioData(bytes);
};

export function defaultImportDeps(): ImportDeps {
  return {
    decode: decodeWithOfflineContext,
    store: createIndexedDbTrackStore(),
    newId: () => crypto.randomUUID(),
    now: () => new Date(),
  };
}

export async function importTrack(
  file: Blob & { name?: string },
  deps: ImportDeps = defaultImportDeps(),
): Promise<ImportResult> {
  if (file.size > MAX_TRACK_BYTES) return { ok: false, reason: 'too-big' };

  let bytes: ArrayBuffer;
  let duration: number;
  try {
    bytes = await file.arrayBuffer();
    // decodeAudioData may detach its input, so decode a copy and keep the original.
    ({ duration } = await deps.decode(bytes.slice(0)));
  } catch {
    return { ok: false, reason: 'unreadable' };
  }
  if (!Number.isFinite(duration) || duration <= 0) return { ok: false, reason: 'unreadable' };

  const durationMs = Math.round(duration * 1000);
  if (durationMs > MAX_TRACK_MS) return { ok: false, reason: 'too-long' };
  if (durationMs < MIN_TRACK_MS) return { ok: false, reason: 'too-short' };

  const track: Track = {
    id: deps.newId(),
    title: trackTitle(file.name),
    importedAt: deps.now().toISOString(),
    durationMs,
    mimeType: file.type || 'audio/*',
  };
  try {
    await deps.store.save(track, bytes);
  } catch {
    return { ok: false, reason: 'save-failed' };
  }
  return { ok: true, track };
}
