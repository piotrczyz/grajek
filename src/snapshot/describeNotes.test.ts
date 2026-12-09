import { describe, expect, it } from 'vitest';
import { describeNotes } from './describeNotes.ts';
import type { NoteSummary } from './noteCollector.ts';

const PLAYED = 100_000;

function summary(over: Partial<NoteSummary> = {}): NoteSummary {
  const pitchClassMs = new Array<number>(12).fill(0);
  [0, 2, 4, 5, 7, 9, 11].forEach((pc) => {
    pitchClassMs[pc] = 6000;
  });
  return {
    eventCount: 40,
    phraseCount: 6,
    notedMs: 42_000,
    pitchClassMs,
    lowMidi: 60,
    highMidi: 79,
    octaveSuspectEvents: 0,
    octaveSuspectFrames: 0,
    keptFrames: 2000,
    unstableEvents: 2,
    ...over,
  };
}

describe('describeNotes', () => {
  it('describes a clear session with used pitch classes, range and scale', () => {
    const part = describeNotes(summary(), PLAYED);
    expect(part.status).toBe('described');
    if (part.status !== 'described') return;
    expect(part.noteCount).toBe(40);
    expect(part.pitchClasses).toHaveLength(7);
    expect(part.pitchClasses[0]).toEqual({ pc: 0, share: 0.14 });
    expect(part.lowMidi).toBe(60);
    expect(part.highMidi).toBe(79);
    expect(part.scale).toEqual({ tonic: 0, fit: 1 });
  });

  it('lists only pitch classes with at least 3% of the noted time, most used first', () => {
    const pitchClassMs = new Array<number>(12).fill(0);
    pitchClassMs[7] = 20_000;
    pitchClassMs[2] = 20_000;
    pitchClassMs[4] = 1_200; // exactly 3% of 40_000
    pitchClassMs[9] = 1_199; // just under
    pitchClassMs[0] = 0;
    pitchClassMs[5] = 0;
    const part = describeNotes(summary({ pitchClassMs, notedMs: 40_000 }), PLAYED);
    if (part.status !== 'described') throw new Error('expected described');
    expect(part.pitchClasses.map((p) => p.pc)).toEqual([2, 7, 4]);
    expect(part.scale).toBeNull();
  });

  it('is uncertain with too few notes at the thresholds', () => {
    expect(describeNotes(summary({ eventCount: 11 }), PLAYED)).toEqual({ status: 'uncertain', reason: 'too-few-notes' });
    expect(describeNotes(summary({ eventCount: 12 }), PLAYED).status).toBe('described');
    expect(describeNotes(summary({ phraseCount: 2 }), PLAYED)).toEqual({ status: 'uncertain', reason: 'too-few-notes' });
    expect(describeNotes(summary({ phraseCount: 3 }), PLAYED).status).toBe('described');
  });

  it('is uncertain with an unclear signal when little of the time is covered by notes', () => {
    expect(describeNotes(summary({ notedMs: 34_999 }), PLAYED)).toEqual({ status: 'uncertain', reason: 'unclear-signal' });
    expect(describeNotes(summary({ notedMs: 35_000 }), PLAYED).status).toBe('described');
    expect(describeNotes(summary(), 0)).toEqual({ status: 'uncertain', reason: 'unclear-signal' });
  });

  it('is uncertain when too many events or frames look like octave confusion', () => {
    expect(describeNotes(summary({ eventCount: 40, octaveSuspectEvents: 11 }), PLAYED)).toEqual({
      status: 'uncertain',
      reason: 'unclear-signal',
    });
    expect(describeNotes(summary({ eventCount: 40, octaveSuspectEvents: 10 }), PLAYED).status).toBe('described');
    expect(describeNotes(summary({ keptFrames: 1000, octaveSuspectFrames: 251 }), PLAYED)).toEqual({
      status: 'uncertain',
      reason: 'unclear-signal',
    });
    expect(describeNotes(summary({ keptFrames: 1000, octaveSuspectFrames: 250 }), PLAYED).status).toBe('described');
  });

  it('is uncertain when more than half of all events were unstable', () => {
    expect(describeNotes(summary({ eventCount: 12, unstableEvents: 12 }), PLAYED).status).toBe('described');
    expect(describeNotes(summary({ eventCount: 12, unstableEvents: 13 }), PLAYED)).toEqual({
      status: 'uncertain',
      reason: 'unclear-signal',
    });
  });

  it('checks the note count before the signal quality', () => {
    expect(describeNotes(summary({ eventCount: 3, unstableEvents: 50 }), PLAYED)).toEqual({
      status: 'uncertain',
      reason: 'too-few-notes',
    });
  });
});
