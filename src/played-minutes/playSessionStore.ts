/**
 * Persistence of microphone listening sessions.
 *
 * The `playSessions` IndexedDB store (migration v6) holds one record per
 * finished session. `playedMs` is the time an instrument was heard, `totalMs`
 * the session length; `day` is the local date of the session start. Nothing
 * here leaves the device.
 */
import { weekDays } from '../practice/week.ts';
import { createConnection, type OpenConnection } from '../storage/index.ts';
import type { Snapshot } from '../snapshot/types.ts';

export interface PlaySession {
  id: string;
  startedAt: string;
  endedAt: string;
  /** Local calendar date of the start, `YYYY-MM-DD` (see `dayKey`). */
  day: string;
  playedMs: number;
  totalMs: number;
  /** Optional, set by Graj: a backing track was playing, so the minutes may include speaker bleed. */
  withBacking?: boolean;
  /** Optional, set by Graj: the instrument the player chose. */
  instrument?: string;
  /** Optional, set by Graj: the after-playing snapshot (numbers and ids only; see `src/snapshot`). */
  snapshot?: Snapshot;
}

export interface WeekTotals {
  thisWeekMs: number;
  lastWeekMs: number;
}

export interface PlaySessionStore {
  /** Validates and saves a finished session; rejects with `PlaySessionError` on invalid input. */
  save(session: PlaySession): Promise<PlaySession>;
  /** Played milliseconds of the local Monday-to-Sunday week of `now` and of the week before. */
  weekTotals(now: Date): Promise<WeekTotals>;
  /**
   * The newest session of `instrument` that started before `beforeStartedAt`
   * and carries a version 1 snapshot, or null.
   */
  previousSnapshotSession(instrument: string, beforeStartedAt: string): Promise<PlaySession | null>;
  /** The records of the local Monday-to-Sunday week containing `when`. */
  weekSessions(when: Date): Promise<PlaySession[]>;
}

export type PlaySessionErrorReason = 'played-not-positive' | 'played-exceeds-total' | 'invalid';

export class PlaySessionError extends Error {
  readonly reason: PlaySessionErrorReason;

  constructor(reason: PlaySessionErrorReason) {
    super(`Invalid play session: ${reason}`);
    this.name = 'PlaySessionError';
    this.reason = reason;
  }
}

const PLAY_SESSIONS_STORE = 'playSessions';
const BY_DAY = 'byDay';
const DAY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function validate(session: PlaySession): void {
  if (!Number.isFinite(session.playedMs) || !Number.isFinite(session.totalMs)) {
    throw new PlaySessionError('invalid');
  }
  if (session.playedMs <= 0) throw new PlaySessionError('played-not-positive');
  if (session.playedMs > session.totalMs) throw new PlaySessionError('played-exceeds-total');
  if (!session.id || !DAY_PATTERN.test(session.day)) throw new PlaySessionError('invalid');
}

export function createIndexedDbPlaySessionStore(open?: OpenConnection): PlaySessionStore {
  const db = createConnection(open);

  async function readWeek(when: Date): Promise<PlaySession[]> {
    const days = weekDays(when);
    const range = IDBKeyRange.bound(days[0], days[6]);
    return (await (await db()).getAllFromIndex(
      PLAY_SESSIONS_STORE,
      BY_DAY,
      range,
    )) as PlaySession[];
  }

  async function sumWeek(when: Date): Promise<number> {
    return (await readWeek(when)).reduce((sum, record) => sum + record.playedMs, 0);
  }

  return {
    async save(session) {
      validate(session);
      await (await db()).put(PLAY_SESSIONS_STORE, session);
      return session;
    },

    async previousSnapshotSession(instrument, beforeStartedAt) {
      // Walks the day index from the newest day back. Sessions of one day come
      // in no useful order, so the whole day of the first match is read and the
      // latest start wins.
      const tx = (await db()).transaction(PLAY_SESSIONS_STORE);
      let best: PlaySession | null = null;
      let cursor = await tx.store.index(BY_DAY).openCursor(null, 'prev');
      while (cursor) {
        const record = cursor.value as PlaySession;
        if (best && record.day < best.day) break;
        if (
          record.instrument === instrument &&
          record.snapshot?.v === 1 &&
          record.startedAt < beforeStartedAt &&
          (!best || record.startedAt > best.startedAt)
        ) {
          best = record;
        }
        cursor = await cursor.continue();
      }
      await tx.done;
      return best;
    },

    weekSessions(when) {
      return readWeek(when);
    },

    async weekTotals(now) {
      // Built from local parts so DST changes never skip or repeat a day.
      const weekBefore = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 7);
      const [thisWeekMs, lastWeekMs] = await Promise.all([sumWeek(now), sumWeek(weekBefore)]);
      return { thisWeekMs, lastWeekMs };
    },
  };
}
