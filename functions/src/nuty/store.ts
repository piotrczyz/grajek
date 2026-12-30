import { randomUUID } from 'node:crypto';
import { Timestamp, type Firestore } from 'firebase-admin/firestore';
import type { Storage } from 'firebase-admin/storage';
import { readWindow } from '../rate-limit.js';

export const READS_COLLECTION = 'nutyReads';
export const READ_LIMITS_COLLECTION = 'nutyRateLimits';
export const PHOTO_FOLDER = 'nuty';
/** A result nobody picked up expires after a day (Firestore TTL). */
export const TTL_MS = 24 * 60 * 60 * 1000;

export type ReadState =
  | { status: 'pending' }
  | { status: 'done'; musicxml: string }
  | { status: 'failed'; reason: string };

export type StoredRead = ReadState & { createdAt: Date };

export interface ReadLimit {
  key: string;
  limit: number;
  windowMs: number;
}

/** `generation` tells apart the reads that reuse one id after a `DELETE`. */
export type Reservation =
  | { status: 'reserved'; generation: string }
  | { status: 'exists' }
  | { status: 'limited'; retryAfterSec: number };

/** The only code that touches the photos in Storage and the reads in Firestore. */
export interface NutyStore {
  get(id: string): Promise<StoredRead | null>;
  /**
   * Takes a free id and counts it against every limit, all in one transaction;
   * a taken id or a full limit counts nothing.
   */
  reserve(id: string, limits: readonly ReadLimit[], now: Date): Promise<Reservation>;
  /**
   * Saves the photo of a reservation, then marks the read pending (which starts
   * the reading). Leaves nothing behind when it fails or the read was removed.
   */
  start(id: string, generation: string, photo: Buffer, contentType: string): Promise<void>;
  photo(id: string, generation: string): Promise<Buffer>;
  /** Stores the outcome; does nothing when that generation was removed meanwhile. */
  finish(id: string, generation: string, state: ReadState): Promise<void>;
  deletePhoto(id: string, generation: string): Promise<void>;
  /** Deletes the read and its photo. */
  remove(id: string): Promise<void>;
}

/** Stored status of a reserved read whose photo is not saved yet. */
export const UPLOADING = 'uploading';

export function createNutyStore(db: Firestore, storage: Storage): NutyStore {
  const read = (id: string) => db.collection(READS_COLLECTION).doc(id);
  const file = (id: string, generation: string) =>
    storage.bucket().file(`${PHOTO_FOLDER}/${id}/${generation}`);
  const deletePhoto = async (id: string, generation: string) => {
    await file(id, generation).delete({ ignoreNotFound: true });
  };
  /** Changes the read only while it still is this generation; says whether it was. */
  const whileCurrent = (id: string, generation: string, change: Record<string, unknown> | null) =>
    db.runTransaction(async (tx) => {
      const ref = read(id);
      if ((await tx.get(ref)).data()?.generation !== generation) {
        return false;
      }
      if (change) {
        tx.update(ref, change);
      } else {
        tx.delete(ref);
      }
      return true;
    });

  return {
    async get(id) {
      const data = (await read(id).get()).data();
      if (!data) {
        return null;
      }
      const { createdAt, status, musicxml, reason } = data;
      return {
        createdAt: (createdAt as Timestamp).toDate(),
        status: status === UPLOADING ? 'pending' : status,
        musicxml,
        reason,
      } as StoredRead;
    },

    reserve(id, limits, now) {
      return db.runTransaction(async (tx): Promise<Reservation> => {
        if ((await tx.get(read(id))).exists) {
          return { status: 'exists' };
        }
        const counts: Array<() => void> = [];
        for (const { key, limit, windowMs } of limits) {
          const ref = db.collection(READ_LIMITS_COLLECTION).doc(key);
          const hit = await readWindow(tx, ref, now, limit, windowMs);
          if (!hit.allowed) {
            return { status: 'limited', retryAfterSec: hit.retryAfterSec };
          }
          counts.push(hit.count);
        }
        const generation = randomUUID();
        counts.forEach((count) => count());
        tx.create(read(id), {
          status: UPLOADING,
          generation,
          createdAt: Timestamp.fromDate(now),
          expireAt: Timestamp.fromDate(new Date(now.getTime() + TTL_MS)),
        });
        return { status: 'reserved', generation };
      });
    },

    async start(id, generation, photo, contentType) {
      try {
        await file(id, generation).save(photo, { contentType, resumable: false });
        if (!(await whileCurrent(id, generation, { status: 'pending' }))) {
          await deletePhoto(id, generation);
        }
      } catch (error) {
        // Frees the id, so that a retry can send the photo again.
        await Promise.allSettled([deletePhoto(id, generation), whileCurrent(id, generation, null)]);
        throw error;
      }
    },

    async photo(id, generation) {
      const [content] = await file(id, generation).download();
      return content;
    },

    async finish(id, generation, state) {
      await whileCurrent(id, generation, { ...state });
    },

    deletePhoto,

    async remove(id) {
      const generation = await db.runTransaction(async (tx) => {
        const current = (await tx.get(read(id))).data()?.generation as string | undefined;
        tx.delete(read(id));
        return current;
      });
      if (generation) {
        await deletePhoto(id, generation);
      }
    },
  };
}
