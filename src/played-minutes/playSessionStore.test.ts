import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { dayKey } from '../practice/week.ts';
import { openDb } from '../storage/index.ts';
import type { Snapshot } from '../snapshot/types.ts';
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

const SNAPSHOT: Snapshot = {
  v: 1,
  tempo: { mainBpm: 90, minBpm: 90, maxBpm: 90 },
  notes: { status: 'minutes-only' },
  change: null,
  suggestion: { id: 'other-style' },
};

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

  it('round-trips the snapshot field and leaves records without it unchanged', async () => {
    const name = uniqueName();
    const store = storeOn(name);
    const withSnapshot = await store.save({
      ...session(new Date(2026, 11, 2, 18, 0), 60_000),
      instrument: 'Flet',
      snapshot: SNAPSHOT,
    });
    const plain = await store.save(session(new Date(2026, 11, 3, 18, 0), 30_000));

    const db = await openDb({ name });
    expect(await db.get('playSessions', withSnapshot.id)).toEqual(withSnapshot);
    const stored = await db.get('playSessions', plain.id);
    expect(stored).toEqual(plain);
    expect(stored).not.toHaveProperty('snapshot');
    db.close();
    expect((await store.weekTotals(NOW)).thisWeekMs).toBe(90_000);
  });
});

describe('previousSnapshotSession', () => {
  const at = (day: number, hour: number) => new Date(2026, 11, day, hour, 0);
  const withSnap = (start: Date, instrument: string, over: Partial<PlaySession> = {}): PlaySession => ({
    ...session(start, 60_000),
    instrument,
    snapshot: SNAPSHOT,
    ...over,
  });

  it('is null for an empty store', async () => {
    expect(await storeOn(uniqueName()).previousSnapshotSession('Flet', at(5, 12).toISOString())).toBeNull();
  });

  it('finds the newest older session of the same instrument', async () => {
    const store = storeOn(uniqueName());
    await store.save(withSnap(at(1, 10), 'Flet'));
    const newest = await store.save(withSnap(at(3, 10), 'Flet'));
    await store.save(withSnap(at(2, 10), 'Flet'));
    const found = await store.previousSnapshotSession('Flet', at(5, 10).toISOString());
    expect(found?.id).toBe(newest.id);
  });

  it('picks the latest start among sessions of the same day', async () => {
    const store = storeOn(uniqueName());
    const saved = [];
    for (const hour of [9, 20, 14, 11]) saved.push(await store.save(withSnap(at(3, hour), 'Flet')));
    const found = await store.previousSnapshotSession('Flet', at(5, 10).toISOString());
    expect(found?.id).toBe(saved[1].id);
  });

  it('uses only sessions that started before the given time', async () => {
    const store = storeOn(uniqueName());
    const earlier = await store.save(withSnap(at(3, 9), 'Flet'));
    await store.save(withSnap(at(3, 18), 'Flet'));
    await store.save(withSnap(at(4, 9), 'Flet'));
    expect((await store.previousSnapshotSession('Flet', at(3, 12).toISOString()))?.id).toBe(earlier.id);
    expect(await store.previousSnapshotSession('Flet', at(3, 9).toISOString())).toBeNull();
  });

  it('skips other instruments, records without a snapshot and other versions', async () => {
    const store = storeOn(uniqueName());
    const wanted = await store.save(withSnap(at(1, 10), 'Flet'));
    await store.save(withSnap(at(2, 10), 'Skrzypce'));
    await store.save({ ...session(at(3, 10), 60_000), instrument: 'Flet' });
    await store.save(withSnap(at(4, 10), 'Flet', { snapshot: { ...SNAPSHOT, v: 2 } as unknown as Snapshot }));
    expect((await store.previousSnapshotSession('Flet', at(6, 10).toISOString()))?.id).toBe(wanted.id);
    expect(await store.previousSnapshotSession('Gitara', at(6, 10).toISOString())).toBeNull();
  });
  describe('weekSessions', () => {
    it('returns only the records of the given week, Monday and Sunday included', async () => {
      const store = storeOn(uniqueName());
      await store.save(session(new Date(2026, 10, 29, 23, 0), 60_000)); // Sunday before
      const monday = await store.save(session(new Date(2026, 10, 30, 0, 5), 60_000));
      const wednesday = await store.save(session(new Date(2026, 11, 2, 12, 0), 60_000));
      const sunday = await store.save(session(new Date(2026, 11, 6, 23, 50), 60_000));
      await store.save(session(new Date(2026, 11, 7, 0, 5), 60_000)); // Monday after
      const ids = (await store.weekSessions(NOW)).map((record) => record.id).sort();
      expect(ids).toEqual([monday.id, wednesday.id, sunday.id].sort());
    });

    it('returns an empty list for an empty week', async () => {
      expect(await storeOn(uniqueName()).weekSessions(NOW)).toEqual([]);
    });
  });
});
