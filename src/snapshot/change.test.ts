import { describe, expect, it } from 'vitest';
import { compareWithPrevious } from './change.ts';
import { described, snapshot, TEMPO } from './fixtures.ts';
import type { NotesPart } from './types.ts';

const previous = (notes: NotesPart, tempoMain = 90, playedMs = 120_000) => ({
  startedAt: '2026-12-01T10:00:00.000Z',
  playedMs,
  snapshot: snapshot({ notes, tempo: { mainBpm: tempoMain, minBpm: tempoMain, maxBpm: tempoMain } }),
});

const current = (notes: NotesPart, over = {}) => ({
  playedMs: 300_000,
  tempo: TEMPO,
  notes,
  startedAt: '2026-12-02T10:00:00.000Z',
  ...over,
});

describe('compareWithPrevious', () => {
  it('is null without a previous snapshot', () => {
    expect(compareWithPrevious(current({ status: 'minutes-only' }), null)).toBeNull();
  });

  it('compares minutes and tempo when notes are not described', () => {
    const change = compareWithPrevious(current({ status: 'minutes-only' }), previous({ status: 'minutes-only' }, 80));
    expect(change).toEqual({
      sinceStartedAt: '2026-12-01T10:00:00.000Z',
      playedMsDelta: 180_000,
      tempoDeltaBpm: 10,
      newPitchClasses: [],
      rangeDeltaSemitones: null,
    });
  });

  it('adds new pitch classes and the range change when both sides are described', () => {
    const before = described({
      pitchClasses: [
        { pc: 0, share: 0.5 },
        { pc: 4, share: 0.5 },
      ],
      lowMidi: 60,
      highMidi: 67,
    });
    const now = described({
      pitchClasses: [
        { pc: 0, share: 0.4 },
        { pc: 7, share: 0.3 },
        { pc: 11, share: 0.2 },
        { pc: 4, share: 0.1 },
      ],
      lowMidi: 60,
      highMidi: 74,
    });
    const change = compareWithPrevious(current(now), previous(before));
    expect(change?.newPitchClasses).toEqual([7, 11]);
    expect(change?.rangeDeltaSemitones).toBe(7);
    expect(change?.tempoDeltaBpm).toBe(0);
  });

  it('leaves note facts out when either side is uncertain or minutes-only', () => {
    const uncertain: NotesPart = { status: 'uncertain', reason: 'too-few-notes' };
    for (const [now, before] of [
      [described(), uncertain],
      [uncertain, described()],
      [described(), { status: 'minutes-only' } as NotesPart],
    ] as const) {
      const change = compareWithPrevious(current(now), previous(before));
      expect(change?.newPitchClasses).toEqual([]);
      expect(change?.rangeDeltaSemitones).toBeNull();
    }
  });

  it('reports a negative delta for a shorter session', () => {
    const change = compareWithPrevious(current({ status: 'minutes-only' }, { playedMs: 60_000 }), previous({ status: 'minutes-only' }));
    expect(change?.playedMsDelta).toBe(-60_000);
  });
});
