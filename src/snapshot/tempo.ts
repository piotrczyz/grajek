import type { TempoPart } from './types.ts';

/** A BPM must be held this long to widen the range shown in the snapshot. */
export const MIN_HELD_MS = 5000;

export interface TempoTrail {
  /** The backing tempo changed to `bpm` at `atMs`. */
  change(bpm: number, atMs: number): void;
  summary(endMs: number): TempoPart;
}

/**
 * Time spent at each requested BPM during a session. The tempo changes live in
 * Graj, so one last value would hide it: the main BPM is the one with most
 * time, the range spans the BPMs held for at least MIN_HELD_MS (the main one at
 * least), so a short blip while hunting for a tempo does not widen it.
 */
export function createTempoTrail(startMs: number, bpm: number): TempoTrail {
  const spent = new Map<number, number>([[bpm, 0]]);
  let current = bpm;
  let since = startMs;

  const close = (atMs: number) => {
    const elapsed = Math.max(0, atMs - since);
    spent.set(current, (spent.get(current) ?? 0) + elapsed);
    since = Math.max(since, atMs);
  };

  return {
    change(next, atMs) {
      if (next === current) return;
      close(atMs);
      current = next;
      if (!spent.has(next)) spent.set(next, 0);
    },
    summary(endMs) {
      const totals = new Map(spent);
      totals.set(current, (totals.get(current) ?? 0) + Math.max(0, endMs - since));
      // First entry wins a tie: the tempo the session reached first.
      let mainBpm = bpm;
      let mainMs = -1;
      for (const [value, ms] of totals) {
        if (ms > mainMs) {
          mainBpm = value;
          mainMs = ms;
        }
      }
      const held = [...totals].filter(([value, ms]) => value === mainBpm || ms >= MIN_HELD_MS).map(([value]) => value);
      return { mainBpm, minBpm: Math.min(...held), maxBpm: Math.max(...held) };
    },
  };
}
