/**
 * The weekly progress report, by rules only (ADR 0005): two weeks of play
 * sessions in, a JSON-safe report out. The player is compared only with
 * themselves (ADR 0002).
 */
import { MAX_BPM, MIN_BPM } from '../graj/music/theory.ts';
import type { PlaySession } from '../played-minutes/playSessionStore.ts';
import type { Snapshot, UsedPitchClass } from '../snapshot/types.ts';
import { weekDays } from '../practice/week.ts';
import type { WeekChange, WeekNotes, WeekReport, WeekSuggestion, WeeklyReport } from './types.ts';

/** A pitch class counts for the week when it carries at least this share of the weight. */
const MIN_PC_WEIGHT = 0.03;
const TEMPO_STEP = 10;

/**
 * A date inside each of the two weeks of a report: the Monday-to-Sunday week
 * before the week of `now`, and the week before that. Built from local parts
 * so DST changes never shift a week.
 */
export function reportWeeks(now: Date): { week: Date; before: Date } {
  return {
    week: new Date(now.getFullYear(), now.getMonth(), now.getDate() - 7),
    before: new Date(now.getFullYear(), now.getMonth(), now.getDate() - 14),
  };
}

/** `YYYY-MM-DD` of the Monday of the week containing `date`. */
export function weekStartKey(date: Date): string {
  return weekDays(date)[0];
}

function snapshotsOf(sessions: PlaySession[]): { snapshot: Snapshot; playedMs: number }[] {
  return sessions
    .filter((session) => session.snapshot?.v === 1)
    .map((session) => ({ snapshot: session.snapshot as Snapshot, playedMs: session.playedMs }));
}

function mainBpmOf(sessions: PlaySession[]): number | null {
  const byBpm = new Map<number, number>();
  for (const { snapshot, playedMs } of snapshotsOf(sessions)) {
    byBpm.set(snapshot.tempo.mainBpm, (byBpm.get(snapshot.tempo.mainBpm) ?? 0) + playedMs);
  }
  let best: number | null = null;
  let bestMs = -1;
  for (const [bpm, ms] of byBpm) {
    if (ms > bestMs) {
      best = bpm;
      bestMs = ms;
    }
  }
  return best;
}

function notesOf(sessions: PlaySession[]): WeekNotes {
  const weight = new Array<number>(12).fill(0);
  let total = 0;
  let low = Infinity;
  let high = -Infinity;
  let described = false;
  let uncertain = false;
  for (const { snapshot, playedMs } of snapshotsOf(sessions)) {
    const { notes } = snapshot;
    if (notes.status === 'uncertain') uncertain = true;
    if (notes.status !== 'described') continue;
    described = true;
    low = Math.min(low, notes.lowMidi);
    high = Math.max(high, notes.highMidi);
    for (const { pc, share } of notes.pitchClasses) {
      weight[pc] += share * playedMs;
      total += share * playedMs;
    }
  }
  if (described) {
    const pitchClasses: UsedPitchClass[] = weight
      .map((w, pc) => ({ pc, w }))
      .filter(({ w }) => total > 0 && w / total >= MIN_PC_WEIGHT)
      .sort((a, b) => b.w - a.w || a.pc - b.pc)
      .map(({ pc, w }) => ({ pc, share: Math.round((w / total) * 100) / 100 }));
    return { status: 'described', pitchClasses, lowMidi: low, highMidi: high };
  }
  return uncertain ? { status: 'uncertain' } : { status: 'none' };
}

function totals(sessions: PlaySession[]) {
  return {
    playedMs: sessions.reduce((sum, session) => sum + session.playedMs, 0),
    daysPlayed: new Set(sessions.map((session) => session.day)).size,
  };
}

function suggest(notes: WeekNotes, week: PlaySession[]): WeekSuggestion {
  if (notes.status === 'uncertain') return { id: 'closer-to-phone' };
  const snapshots = snapshotsOf(week);
  if (snapshots.length === 0) return { id: 'try-graj' };
  const mains = new Set(snapshots.map(({ snapshot }) => snapshot.tempo.mainBpm));
  if (mains.size === 1) {
    const main = [...mains][0];
    const bpm = main + TEMPO_STEP <= MAX_BPM ? main + TEMPO_STEP : Math.max(MIN_BPM, main - TEMPO_STEP);
    return { id: 'other-tempo', bpm };
  }
  return { id: 'other-style' };
}

/**
 * `week` and `before` are the records of the reported week and of the week
 * before it. Records whose snapshot is not version 1 count for minutes and
 * days only.
 */
export function buildWeeklyReport(
  week: PlaySession[],
  before: PlaySession[],
  weekStart: string,
): WeeklyReport | null {
  if (week.length === 0) return before.length > 0 ? { kind: 'quiet', weekStart } : null;

  const { playedMs, daysPlayed } = totals(week);
  const ordered = [...week].sort((a, b) => a.startedAt.localeCompare(b.startedAt));
  const instruments: string[] = [];
  for (const session of ordered) {
    if (session.instrument && !instruments.includes(session.instrument)) {
      instruments.push(session.instrument);
    }
  }

  const snapshots = snapshotsOf(week);
  const mainBpm = mainBpmOf(week);
  const tempo =
    snapshots.length > 0 && mainBpm !== null
      ? {
          mainBpm,
          minBpm: Math.min(...snapshots.map(({ snapshot }) => snapshot.tempo.minBpm)),
          maxBpm: Math.max(...snapshots.map(({ snapshot }) => snapshot.tempo.maxBpm)),
        }
      : null;

  const notes = notesOf(week);

  let change: WeekChange | null = null;
  if (before.length > 0) {
    const previous = totals(before);
    const previousMain = mainBpmOf(before);
    const previousNotes = notesOf(before);
    const used = new Set(
      previousNotes.status === 'described' ? previousNotes.pitchClasses.map((p) => p.pc) : [],
    );
    change = {
      playedMsDelta: playedMs - previous.playedMs,
      daysPlayedDelta: daysPlayed - previous.daysPlayed,
      tempoDeltaBpm: mainBpm !== null && previousMain !== null ? mainBpm - previousMain : 0,
      newPitchClasses:
        notes.status === 'described' && previousNotes.status === 'described'
          ? notes.pitchClasses.map((p) => p.pc).filter((pc) => !used.has(pc))
          : [],
    };
  }

  const report: WeekReport = {
    kind: 'week',
    weekStart,
    playedMs,
    daysPlayed,
    sessionCount: week.length,
    instruments,
    tempo,
    notes,
    change,
    suggestion: suggest(notes, week),
  };
  return report;
}
