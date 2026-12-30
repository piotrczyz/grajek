import { Timestamp, type Firestore } from 'firebase-admin/firestore';
import type { Storage } from 'firebase-admin/storage';
import { hitWindow, type RateLimitResult } from '../rate-limit.js';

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

/** The only code that touches the photos in Storage and the reads in Firestore. */
export interface NutyStore {
  get(id: string): Promise<StoredRead | null>;
  /** Saves the photo, then the pending read (which starts the reading). */
  start(id: string, photo: Buffer, contentType: string, now: Date): Promise<void>;
  photo(id: string): Promise<Buffer>;
  /** Stores the outcome; does nothing when the read was removed meanwhile. */
  finish(id: string, state: ReadState): Promise<void>;
  deletePhoto(id: string): Promise<void>;
  /** Deletes the read and its photo. */
  remove(id: string): Promise<void>;
  hitRateLimit(key: string, now: Date, limit: number, windowMs: number): Promise<RateLimitResult>;
}

/** gRPC code of a missing Firestore document. */
const NOT_FOUND = 5;

export function createNutyStore(db: Firestore, storage: Storage): NutyStore {
  const read = (id: string) => db.collection(READS_COLLECTION).doc(id);
  const file = (id: string) => storage.bucket().file(`${PHOTO_FOLDER}/${id}`);
  const deletePhoto = async (id: string) => {
    await file(id).delete({ ignoreNotFound: true });
  };

  return {
    async get(id) {
      const data = (await read(id).get()).data();
      if (!data) {
        return null;
      }
      const { createdAt, status, musicxml, reason } = data;
      return { createdAt: (createdAt as Timestamp).toDate(), status, musicxml, reason } as StoredRead;
    },

    async start(id, photo, contentType, now) {
      await file(id).save(photo, { contentType, resumable: false });
      try {
        await read(id).create({
          status: 'pending',
          createdAt: Timestamp.fromDate(now),
          expireAt: Timestamp.fromDate(new Date(now.getTime() + TTL_MS)),
        });
      } catch (error) {
        await deletePhoto(id);
        throw error;
      }
    },

    async photo(id) {
      const [content] = await file(id).download();
      return content;
    },

    async finish(id, state) {
      try {
        await read(id).update({ ...state });
      } catch (error) {
        if ((error as { code?: unknown }).code !== NOT_FOUND) {
          throw error;
        }
      }
    },

    deletePhoto,

    async remove(id) {
      await Promise.all([read(id).delete(), deletePhoto(id)]);
    },

    hitRateLimit(key, now, limit, windowMs) {
      return hitWindow(db, db.collection(READ_LIMITS_COLLECTION).doc(key), now, limit, windowMs);
    },
  };
}
