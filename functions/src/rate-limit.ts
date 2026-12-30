import { Timestamp, type DocumentReference, type Firestore } from 'firebase-admin/firestore';

export interface RateLimitResult {
  allowed: boolean;
  retryAfterSec: number;
}

const DAY_MS = 24 * 60 * 60 * 1000;

export function retryAfterSec(windowStart: Date, windowMs: number, now: Date): number {
  return Math.max(1, Math.ceil((windowStart.getTime() + windowMs - now.getTime()) / 1000));
}

/**
 * Counts one hit on `ref` in a fixed window that starts with its first hit;
 * refuses (and counts nothing) once `limit` hits are in.
 */
export function hitWindow(
  db: Firestore,
  ref: DocumentReference,
  now: Date,
  limit: number,
  windowMs: number,
): Promise<RateLimitResult> {
  return db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    const data = snap.exists ? snap.data() : undefined;
    const start = data?.windowStart instanceof Timestamp ? data.windowStart.toDate() : undefined;
    const count = typeof data?.count === 'number' ? data.count : 0;
    if (!start || now.getTime() >= start.getTime() + windowMs) {
      tx.set(ref, {
        windowStart: Timestamp.fromDate(now),
        count: 1,
        expireAt: Timestamp.fromDate(new Date(now.getTime() + windowMs + DAY_MS)),
      });
      return { allowed: true, retryAfterSec: 0 };
    }
    if (count >= limit) {
      return { allowed: false, retryAfterSec: retryAfterSec(start, windowMs, now) };
    }
    tx.update(ref, { count: count + 1 });
    return { allowed: true, retryAfterSec: 0 };
  });
}
