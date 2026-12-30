import {
  Timestamp,
  type DocumentReference,
  type Firestore,
  type Transaction,
} from 'firebase-admin/firestore';

export interface RateLimitResult {
  allowed: boolean;
  retryAfterSec: number;
}

const DAY_MS = 24 * 60 * 60 * 1000;

export function retryAfterSec(windowStart: Date, windowMs: number, now: Date): number {
  return Math.max(1, Math.ceil((windowStart.getTime() + windowMs - now.getTime()) / 1000));
}

export type WindowHit =
  | { allowed: true; count: () => void }
  | { allowed: false; retryAfterSec: number };

/**
 * Reads the fixed window on `ref` (it starts with its first hit) inside `tx`.
 * Nothing is counted until `count` is called, so one transaction can read
 * several windows before it writes any of them.
 */
export async function readWindow(
  tx: Transaction,
  ref: DocumentReference,
  now: Date,
  limit: number,
  windowMs: number,
): Promise<WindowHit> {
  const snap = await tx.get(ref);
  const data = snap.exists ? snap.data() : undefined;
  const start = data?.windowStart instanceof Timestamp ? data.windowStart.toDate() : undefined;
  const count = typeof data?.count === 'number' ? data.count : 0;
  if (!start || now.getTime() >= start.getTime() + windowMs) {
    return {
      allowed: true,
      count: () =>
        void tx.set(ref, {
          windowStart: Timestamp.fromDate(now),
          count: 1,
          expireAt: Timestamp.fromDate(new Date(now.getTime() + windowMs + DAY_MS)),
        }),
    };
  }
  if (count >= limit) {
    return { allowed: false, retryAfterSec: retryAfterSec(start, windowMs, now) };
  }
  return { allowed: true, count: () => void tx.update(ref, { count: count + 1 }) };
}

/** Counts one hit on `ref`; refuses (and counts nothing) once `limit` hits are in. */
export function hitWindow(
  db: Firestore,
  ref: DocumentReference,
  now: Date,
  limit: number,
  windowMs: number,
): Promise<RateLimitResult> {
  return db.runTransaction(async (tx) => {
    const hit = await readWindow(tx, ref, now, limit, windowMs);
    if (!hit.allowed) {
      return { allowed: false, retryAfterSec: hit.retryAfterSec };
    }
    hit.count();
    return { allowed: true, retryAfterSec: 0 };
  });
}
