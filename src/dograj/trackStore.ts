/**
 * Persistence of loaded recordings. `tracks` (migration v8) holds the
 * metadata, `trackAudio` the original file bytes under the track id, so
 * listing tracks never loads audio. Removing a track also removes the takes
 * recorded over it. Nothing here leaves the device.
 */
import { createConnection, type OpenConnection } from '../storage/index.ts';
import type { Take } from './take.ts';
import type { Track } from './track.ts';

export interface TrackStore {
  /** Writes metadata and bytes in one transaction; rejects on invalid input or any write failure. */
  save(track: Track, bytes: ArrayBuffer): Promise<void>;
  /** Newest first. Never loads audio. */
  list(): Promise<Track[]>;
  /** The original file bytes of a track, or null when there are none. */
  loadAudio(id: string): Promise<ArrayBuffer | null>;
  /** Deletes the track, its audio and every take recorded over it, with their audio. */
  remove(id: string): Promise<void>;
}

export class TrackStoreError extends Error {
  constructor() {
    super('Invalid track');
    this.name = 'TrackStoreError';
  }
}

const TRACKS = 'tracks';
const TRACK_AUDIO = 'trackAudio';
const TAKES = 'takes';
const TAKE_AUDIO = 'takeAudio';
const BY_IMPORTED = 'byImported';

function validate(track: Track, bytes: ArrayBuffer): void {
  const ok =
    Boolean(track.id) &&
    Boolean(track.title) &&
    Number.isFinite(Date.parse(track.importedAt)) &&
    Number.isFinite(track.durationMs) &&
    track.durationMs > 0 &&
    bytes instanceof ArrayBuffer &&
    bytes.byteLength > 0;
  if (!ok) throw new TrackStoreError();
}

export function createIndexedDbTrackStore(open?: OpenConnection): TrackStore {
  const db = createConnection(open);

  return {
    async save(track, bytes) {
      validate(track, bytes);
      const tx = (await db()).transaction([TRACKS, TRACK_AUDIO], 'readwrite');
      try {
        await Promise.all([
          tx.objectStore(TRACKS).put(track),
          tx.objectStore(TRACK_AUDIO).put(bytes, track.id),
          tx.done,
        ]);
      } catch (error) {
        try {
          tx.abort();
        } catch {
          // Already aborted by the failing request.
        }
        throw error;
      }
    },

    async list() {
      const rows = (await (await db()).getAllFromIndex(TRACKS, BY_IMPORTED)) as Track[];
      return rows.reverse();
    },

    async loadAudio(id) {
      const audio = (await (await db()).get(TRACK_AUDIO, id)) as ArrayBuffer | undefined;
      return audio ?? null;
    },

    async remove(id) {
      const tx = (await db()).transaction([TRACKS, TRACK_AUDIO, TAKES, TAKE_AUDIO], 'readwrite');
      const takeAudio = tx.objectStore(TAKE_AUDIO);
      const work: Promise<unknown>[] = [tx.objectStore(TRACKS).delete(id), tx.objectStore(TRACK_AUDIO).delete(id)];
      let cursor = await tx.objectStore(TAKES).openCursor();
      while (cursor) {
        const take = cursor.value as Take;
        if (take.base?.kind === 'track' && take.base.trackId === id) {
          work.push(cursor.delete(), takeAudio.delete(take.id));
        }
        cursor = await cursor.continue();
      }
      await Promise.all([...work, tx.done]);
    },
  };
}
