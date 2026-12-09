import { describe, expect, it } from 'vitest';
import { described, TEMPO } from './fixtures.ts';
import { pickSuggestion } from './suggestion.ts';
import type { NotesPart } from './types.ts';

const MIN = 60_000;
const input = (over: Partial<Parameters<typeof pickSuggestion>[0]> = {}) => ({
  playedMs: 10 * MIN,
  notes: { status: 'minutes-only' } as NotesPart,
  tempo: TEMPO,
  previousTempoMainBpm: null,
  ...over,
});

const diatonic = (extra: number[] = []) => {
  const pcs = [0, 2, 4, 5, 7, 9, 11].filter((pc) => !extra.includes(pc));
  return described({
    pitchClasses: pcs.map((pc) => ({ pc, share: 0.14 })),
    scale: { tonic: 0, fit: 1 },
  });
};

describe('pickSuggestion', () => {
  it('asks to move closer when notes are uncertain, before anything else', () => {
    expect(
      pickSuggestion(
        input({ playedMs: MIN, notes: { status: 'uncertain', reason: 'unclear-signal' }, previousTempoMainBpm: 90 }),
      ),
    ).toEqual({ id: 'closer-to-phone' });
  });

  it('invites a longer session under two minutes, before scale and tempo', () => {
    expect(pickSuggestion(input({ playedMs: 2 * MIN - 1, notes: diatonic([5]), previousTempoMainBpm: 90 }))).toEqual({
      id: 'play-longer',
    });
    expect(pickSuggestion(input({ playedMs: 2 * MIN })).id).not.toBe('play-longer');
  });

  it('suggests the first unused scale note counted from the tonic', () => {
    expect(pickSuggestion(input({ notes: diatonic([5, 11]), previousTempoMainBpm: 90 }))).toEqual({
      id: 'add-scale-note',
      pc: 5,
    });
    const gMajor = described({
      pitchClasses: [7, 9, 0, 2, 4, 6].map((pc) => ({ pc, share: 0.16 })),
      scale: { tonic: 7, fit: 1 },
    });
    expect(pickSuggestion(input({ notes: gMajor }))).toEqual({ id: 'add-scale-note', pc: 11 });
  });

  it('suggests another tempo when the last session had the same main tempo', () => {
    expect(pickSuggestion(input({ notes: diatonic(), previousTempoMainBpm: 90 }))).toEqual({ id: 'other-tempo', bpm: 100 });
    expect(
      pickSuggestion(input({ tempo: { mainBpm: 140, minBpm: 140, maxBpm: 140 }, previousTempoMainBpm: 140 })),
    ).toEqual({ id: 'other-tempo', bpm: 130 });
  });

  it('falls back to another style', () => {
    expect(pickSuggestion(input())).toEqual({ id: 'other-style' });
    expect(pickSuggestion(input({ previousTempoMainBpm: 80 }))).toEqual({ id: 'other-style' });
    expect(pickSuggestion(input({ notes: described({ scale: null }) }))).toEqual({ id: 'other-style' });
  });
});
