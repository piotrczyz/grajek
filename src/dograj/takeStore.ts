/**
 * Persistence of takes. `takes` (migration v7) holds the metadata, `takeAudio`
 * the 16-bit PCM of the player's layer under the take id, so listing takes
 * never loads audio. Both stores are written and deleted in one transaction.
 * Nothing here leaves the device.
 */
import { createConnection, type OpenConnection } from '../storage/index.ts';
import type { Take } from './take.ts';

export interface TakeStore {
  /** Writes metadata and audio in one transaction; rejects on invalid input or any write failure (e.g. quota). */
  save(take: Take, pcm: ArrayBuffer): Promise<void>;
  /** Newest first. Never loads audio. */
  list(): Promise<Take[]>;
  /** The PCM of a take, or null when there is none. */
  loadAudio(id: string): Promise<ArrayBuffer | null>;
  remove(id: string): Promise<void>;
}

export class TakeStoreError extends Error {
  constructor() {
    super('Invalid take');
    this.name = 'TakeStoreError';
  }
}

const TAKES = 'takes';
const AUDIO = 'takeAudio';
const BY_CREATED = 'byCreated';
const DAY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function validate(take: Take, pcm: ArrayBuffer): void {
  const ok =
    Boolean(take.id) &&
    DAY_PATTERN.test(take.day) &&
    Number.isFinite(Date.parse(take.createdAt)) &&
    Number.isFinite(take.durationMs) &&
    take.durationMs > 0 &&
    Number.isFinite(take.sampleRate) &&
    take.sampleRate > 0 &&
    Number.isFinite(take.alignMs) &&
    pcm instanceof ArrayBuffer &&
    pcm.byteLength > 0 &&
    pcm.byteLength % 2 === 0;
  if (!ok) throw new TakeStoreError();
}

export function createIndexedDbTakeStore(open?: OpenConnection): TakeStore {
  const db = createConnection(open);

  return {
    async save(take, pcm) {
      validate(take, pcm);
      const tx = (await db()).transaction([TAKES, AUDIO], 'readwrite');
      try {
        await Promise.all([
          tx.objectStore(TAKES).put(take),
          tx.objectStore(AUDIO).put(pcm, take.id),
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
      const rows = (await (await db()).getAllFromIndex(TAKES, BY_CREATED)) as Take[];
      return rows.reverse();
    },

    async loadAudio(id) {
      const audio = (await (await db()).get(AUDIO, id)) as ArrayBuffer | undefined;
      return audio ?? null;
    },

    async remove(id) {
      const tx = (await db()).transaction([TAKES, AUDIO], 'readwrite');
      await Promise.all([tx.objectStore(TAKES).delete(id), tx.objectStore(AUDIO).delete(id), tx.done]);
    },
  };
}
