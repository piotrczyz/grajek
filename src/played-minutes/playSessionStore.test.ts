import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { dayKey } from '../practice/week.ts';
import { openDb } from '../storage/index.ts';
import {
  createIndexedDbPlaySessionStore,
  PlaySessionError,
  type PlaySession,
} from './playSessionStore.ts';

let counter = 0;
const uniqueName = () => `grajek-ps-test-${Date.now()}-${(counter += 1)}`;
const storeOn = (name: string) =>
  createIndexedDbPlaySessionStore((onClose) => openDb({ name, onClose }));

function session(start: Date, playedMs: number, totalMs = playedMs + 60_000): PlaySession {
  return {
    id: crypto.randomUUID(),
    startedAt: start.toISOString(),
    endedAt: new Date(start.getTime() + totalMs).toISOString(),
    day: dayKey(start),
    playedMs,
    totalMs,
  };
}

// Sunday 2026-12-06: this week is Mon 11-30 .. Sun 12-06, last week Mon 11-23 .. Sun 11-29.
const NOW = new Date(2026, 11, 6, 12, 0);

describe('createIndexedDbPlaySessionStore', () => {
  it('returns zero totals when nothing is saved', async () => {
    expect(await storeOn(uniqueName()).weekTotals(NOW)).toEqual({ thisWeekMs: 0, lastWeekMs: 0 });
  });

  it('saves a session and reads it back through a fresh store', async () => {
    const name = uniqueName();
    const saved = await storeOn(name).save(session(new Date(2026, 11, 2, 18, 0), 90_000));
    expect(await storeOn(name).weekTotals(NOW)).toEqual({ thisWeekMs: 90_000, lastWeekMs: 0 });

    const db = await openDb({ name });
    expect(await db.get('playSessions', saved.id)).toEqual(saved);
    db.close();
  });

  it('keeps the optional withBacking and instrument fields on read-back and still sums the minutes', async () => {
    const name = uniqueName();
    const store = storeOn(name);
    const withBacking = await store.save({
      ...session(new Date(2026, 11, 2, 18, 0), 60_000),
      withBacking: true,
      instrument: 'Gitara',
    });
    const plain = await store.save(session(new Date(2026, 11, 3, 18, 0), 30_000));

    const db = await openDb({ name });
    expect(await db.get('playSessions', withBacking.id)).toMatchObject({ withBacking: true, instrument: 'Gitara' });
    const stored = await db.get('playSessions', plain.id);
    expect(stored).toEqual(plain);
    expect(stored).not.toHaveProperty('withBacking');
    db.close();
    expect(await store.weekTotals(NOW)).toEqual({ thisWeekMs: 90_000, lastWeekMs: 0 });
  });

  it('sums several sessions of the same week', async () => {
    const store = storeOn(uniqueName());
    await store.save(session(new Date(2026, 11, 1, 9, 0), 60_000));
    await store.save(session(new Date(2026, 11, 1, 18, 0), 120_000));
    await store.save(session(new Date(2026, 11, 5, 18, 0), 30_000));
    expect((await store.weekTotals(NOW)).thisWeekMs).toBe(210_000);
  });

  it('puts Monday 00:00 and Sunday 23:59 sessions in the right weeks', async () => {
    const store = storeOn(uniqueName());
    await store.save(session(new Date(2026, 10, 30, 0, 0), 1000)); // Monday 00:00, this week
    await store.save(session(new Date(2026, 10, 29, 23, 59), 2000)); // Sunday 23:59, last week
    await store.save(session(new Date(2026, 11, 6, 23, 59), 4000)); // Sunday 23:59, this week
    await store.save(session(new Date(2026, 10, 23, 0, 0), 8000)); // last Monday 00:00, last week
    await store.save(session(new Date(2026, 10, 22, 23, 59), 16_000)); // two weeks ago, neither

    expect(await store.weekTotals(NOW)).toEqual({ thisWeekMs: 5000, lastWeekMs: 10_000 });
  });

  it('moves a Sunday-night session to last week when the week turns over', async () => {
    const store = storeOn(uniqueName());
    await store.save(session(new Date(2026, 11, 6, 23, 59), 4000));
    expect(await store.weekTotals(new Date(2026, 11, 6, 23, 59, 59))).toEqual({
      thisWeekMs: 4000,
      lastWeekMs: 0,
    });
    expect(await store.weekTotals(new Date(2026, 11, 7, 0, 0))).toEqual({
      thisWeekMs: 0,
      lastWeekMs: 4000,
    });
  });

  it('uses the local day, not UTC, for a session just after local midnight', async () => {
    const store = storeOn(uniqueName());
    const justAfterMidnight = new Date(2026, 11, 7, 0, 5);
    const saved = await store.save(session(justAfterMidnight, 5000));
    expect(saved.day).toBe('2026-12-07');
    expect(await store.weekTotals(justAfterMidnight)).toEqual({ thisWeekMs: 5000, lastWeekMs: 0 });
  });

  it.each([
    ['zero played time', { playedMs: 0 }, 'played-not-positive'],
    ['negative played time', { playedMs: -5 }, 'played-not-positive'],
    ['played above total', { playedMs: 70_000, totalMs: 60_000 }, 'played-exceeds-total'],
    ['not a number', { playedMs: Number.NaN }, 'invalid'],
    ['a bad day', { day: '2026-12' }, 'invalid'],
  ])('rejects %s and writes nothing', async (_label, patch, reason) => {
    const name = uniqueName();
    const store = storeOn(name);
    const bad = { ...session(new Date(2026, 11, 2, 18, 0), 1000), ...patch };
    const attempt = store.save(bad);
    await expect(attempt).rejects.toBeInstanceOf(PlaySessionError);
    await expect(attempt).rejects.toMatchObject({ reason });
    expect(await store.weekTotals(NOW)).toEqual({ thisWeekMs: 0, lastWeekMs: 0 });
  });
});
