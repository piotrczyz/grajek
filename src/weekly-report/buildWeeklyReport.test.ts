import { describe, expect, it } from 'vitest';
import type { PlaySession } from '../played-minutes/playSessionStore.ts';
import { described, snapshot } from '../snapshot/fixtures.ts';
import type { NotesPart, Snapshot } from '../snapshot/types.ts';
import { buildWeeklyReport, reportWeeks, weekStartKey } from './buildWeeklyReport.ts';
import type { WeekReport } from './types.ts';

let n = 0;
function play(day: string, over: Partial<PlaySession> = {}): PlaySession {
  n += 1;
  return {
    id: `s${n}`,
    startedAt: `${day}T10:${String(n % 60).padStart(2, '0')}:00.000Z`,
    endedAt: `${day}T11:00:00.000Z`,
    day,
    playedMs: 120_000,
    totalMs: 180_000,
    ...over,
  };
}
const withSnap = (day: string, snap: Partial<Snapshot>, over: Partial<PlaySession> = {}) =>
  play(day, { instrument: 'Gitara', snapshot: snapshot(snap), ...over });
const tempo = (main: number, min = main, max = main) => ({ mainBpm: main, minBpm: min, maxBpm: max });
const asWeek = (r: ReturnType<typeof buildWeeklyReport>) => {
  expect(r?.kind).toBe('week');
  return r as WeekReport;
};

const W = '2026-11-30';

describe('reportWeeks', () => {
  const key = (d: Date) => weekStartKey(d);
  it('is the week before the week of now', () => {
    const { week, before } = reportWeeks(new Date(2026, 11, 9, 12)); // Wednesday
    expect(key(week)).toBe('2026-11-30');
    expect(key(before)).toBe('2026-11-23');
  });
  it('is stable across the week and changes on Monday', () => {
    expect(key(reportWeeks(new Date(2026, 11, 7, 0, 5)).week)).toBe('2026-11-30');
    expect(key(reportWeeks(new Date(2026, 11, 13, 23, 55)).week)).toBe('2026-11-30');
    expect(key(reportWeeks(new Date(2026, 11, 14, 0, 5)).week)).toBe('2026-12-07');
  });
  it('crosses a month', () => {
    const { week, before } = reportWeeks(new Date(2026, 2, 4)); // Wed 2026-03-04
    expect(key(week)).toBe('2026-02-23');
    expect(key(before)).toBe('2026-02-16');
  });
  it('crosses a year', () => {
    const { week, before } = reportWeeks(new Date(2027, 0, 6)); // Wed
    expect(key(week)).toBe('2026-12-28');
    expect(key(before)).toBe('2026-12-21');
  });
  it('crosses the DST changes', () => {
    const spring = reportWeeks(new Date(2026, 3, 1, 0, 30)); // Wed 04-01, after 03-29
    expect(key(spring.week)).toBe('2026-03-23');
    expect(key(spring.before)).toBe('2026-03-16');
    const autumn = reportWeeks(new Date(2026, 9, 28, 0, 30)); // Wed 10-28, after 10-25
    expect(key(autumn.week)).toBe('2026-10-19');
    expect(key(autumn.before)).toBe('2026-10-12');
  });
});

describe('buildWeeklyReport', () => {
  it('is null for an empty week after an empty week', () => {
    expect(buildWeeklyReport([], [], W)).toBeNull();
  });

  it('is quiet for an empty week after a played one', () => {
    expect(buildWeeklyReport([], [play('2026-11-24')], W)).toEqual({ kind: 'quiet', weekStart: W });
  });

  it('describes practice-log sessions only with minutes, no tempo, no notes and try-graj', () => {
    const r = asWeek(buildWeeklyReport([play('2026-12-01'), play('2026-12-01'), play('2026-12-03')], [], W));
    expect(r).toMatchObject({
      weekStart: W,
      playedMs: 360_000,
      daysPlayed: 2,
      sessionCount: 3,
      instruments: [],
      tempo: null,
      notes: { status: 'none' },
      change: null,
      suggestion: { id: 'try-graj' },
    });
  });

  it('counts sessions with a foreign snapshot version for minutes and days only', () => {
    const odd = play('2026-12-02', { snapshot: { ...snapshot(), v: 2 } as unknown as Snapshot });
    const r = asWeek(buildWeeklyReport([odd], [], W));
    expect(r.playedMs).toBe(120_000);
    expect(r.tempo).toBeNull();
    expect(r.suggestion.id).toBe('try-graj');
  });

  it('handles a chord instrument (minutes-only notes) with tempo', () => {
    const r = asWeek(
      buildWeeklyReport(
        [withSnap('2026-12-01', { tempo: tempo(90, 80, 100), notes: { status: 'minutes-only' } })],
        [],
        W,
      ),
    );
    expect(r.notes).toEqual({ status: 'none' });
    expect(r.tempo).toEqual({ mainBpm: 90, minBpm: 80, maxBpm: 100 });
    expect(r.instruments).toEqual(['Gitara']);
  });

  it('reports an uncertain one-note week and suggests playing closer to the phone', () => {
    const notes: NotesPart = { status: 'uncertain', reason: 'too-few-notes' };
    const r = asWeek(buildWeeklyReport([withSnap('2026-12-01', { notes })], [], W));
    expect(r.notes).toEqual({ status: 'uncertain' });
    expect(r.suggestion).toEqual({ id: 'closer-to-phone' });
  });

  it('weights pitch classes by share times played time and takes the range', () => {
    const a = withSnap(
      '2026-12-01',
      { notes: described({ pitchClasses: [{ pc: 0, share: 0.9 }, { pc: 4, share: 0.1 }], lowMidi: 55, highMidi: 70 }) },
      { playedMs: 300_000, totalMs: 400_000 },
    );
    const b = withSnap(
      '2026-12-02',
      { notes: described({ pitchClasses: [{ pc: 4, share: 0.99 }, { pc: 7, share: 0.01 }], lowMidi: 60, highMidi: 79 }) },
      { playedMs: 100_000, totalMs: 200_000 },
    );
    const r = asWeek(buildWeeklyReport([a, b], [], W));
    // weights: pc0 270000, pc4 30000+99000=129000, pc7 1000 (0.25% < 3%, dropped); total 400000
    expect(r.notes).toEqual({
      status: 'described',
      pitchClasses: [
        { pc: 0, share: 0.68 },
        { pc: 4, share: 0.32 },
      ],
      lowMidi: 55,
      highMidi: 79,
    });
  });

  it('lists two instruments in first-played order', () => {
    const flute = withSnap('2026-12-01', {}, { instrument: 'Flet', startedAt: '2026-12-01T09:00:00.000Z' });
    const guitar = withSnap('2026-12-02', {}, { instrument: 'Gitara', startedAt: '2026-12-02T09:00:00.000Z' });
    const flute2 = withSnap('2026-12-03', {}, { instrument: 'Flet', startedAt: '2026-12-03T09:00:00.000Z' });
    expect(asWeek(buildWeeklyReport([guitar, flute2, flute], [], W)).instruments).toEqual(['Flet', 'Gitara']);
  });

  it('uses the main bpm with the most played time and the overall range', () => {
    const a = withSnap('2026-12-01', { tempo: tempo(80, 70, 85) }, { playedMs: 60_000 });
    const b = withSnap('2026-12-02', { tempo: tempo(100, 95, 110) }, { playedMs: 300_000 });
    const r = asWeek(buildWeeklyReport([a, b], [], W));
    expect(r.tempo).toEqual({ mainBpm: 100, minBpm: 70, maxBpm: 110 });
  });

  describe('change against the week before', () => {
    it('is null without a week before and present with one', () => {
      expect(asWeek(buildWeeklyReport([play('2026-12-01')], [], W)).change).toBeNull();
      const r = asWeek(
        buildWeeklyReport([play('2026-12-01'), play('2026-12-02')], [play('2026-11-24', { playedMs: 60_000 })], W),
      );
      expect(r.change).toEqual({ playedMsDelta: 180_000, daysPlayedDelta: 1, tempoDeltaBpm: 0, newPitchClasses: [] });
    });

    it('measures the tempo change and the new notes when both weeks are described', () => {
      const now = withSnap('2026-12-01', {
        tempo: tempo(100),
        notes: described({ pitchClasses: [{ pc: 0, share: 0.5 }, { pc: 4, share: 0.3 }, { pc: 9, share: 0.2 }] }),
      });
      const old = withSnap('2026-11-24', {
        tempo: tempo(90),
        notes: described({ pitchClasses: [{ pc: 0, share: 0.6 }, { pc: 4, share: 0.4 }] }),
      });
      const r = asWeek(buildWeeklyReport([now], [old], W));
      expect(r.change).toMatchObject({ tempoDeltaBpm: 10, newPitchClasses: [9] });
    });

    it('has no tempo change or new notes when the week before has no snapshots', () => {
      const now = withSnap('2026-12-01', { tempo: tempo(100), notes: described() });
      const r = asWeek(buildWeeklyReport([now], [play('2026-11-24')], W));
      expect(r.change).toMatchObject({ tempoDeltaBpm: 0, newPitchClasses: [] });
    });
  });

  describe('suggestion rules', () => {
    const one = (main: number) => asWeek(buildWeeklyReport([withSnap('2026-12-01', { tempo: tempo(main) })], [], W));
    it('other-tempo adds 10 when all snapshots share one main bpm', () => {
      const r = asWeek(
        buildWeeklyReport(
          [withSnap('2026-12-01', { tempo: tempo(90) }), withSnap('2026-12-02', { tempo: tempo(90) })],
          [],
          W,
        ),
      );
      expect(r.suggestion).toEqual({ id: 'other-tempo', bpm: 100 });
    });
    it('other-tempo subtracts 10 above the top', () => {
      expect(one(135).suggestion).toEqual({ id: 'other-tempo', bpm: 125 });
      expect(one(140).suggestion).toEqual({ id: 'other-tempo', bpm: 130 });
    });
    it('other-style when tempos differ', () => {
      const r = asWeek(
        buildWeeklyReport(
          [withSnap('2026-12-01', { tempo: tempo(80) }), withSnap('2026-12-02', { tempo: tempo(100) })],
          [],
          W,
        ),
      );
      expect(r.suggestion).toEqual({ id: 'other-style' });
    });
    it('uncertain wins over a shared tempo', () => {
      const r = asWeek(
        buildWeeklyReport([withSnap('2026-12-01', { notes: { status: 'uncertain', reason: 'unclear-signal' } })], [], W),
      );
      expect(r.suggestion.id).toBe('closer-to-phone');
    });
    it('a described snapshot next to an uncertain one keeps the described notes', () => {
      const r = asWeek(
        buildWeeklyReport(
          [
            withSnap('2026-12-01', { notes: { status: 'uncertain', reason: 'too-few-notes' }, tempo: tempo(80) }),
            withSnap('2026-12-02', { notes: described(), tempo: tempo(100) }),
          ],
          [],
          W,
        ),
      );
      expect(r.notes.status).toBe('described');
      expect(r.suggestion.id).toBe('other-style');
    });
    it('try-graj when there are no snapshots', () => {
      expect(asWeek(buildWeeklyReport([play('2026-12-01')], [], W)).suggestion).toEqual({ id: 'try-graj' });
    });
  });
});
