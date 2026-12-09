import { describe, expect, it } from 'vitest';
import { buildSnapshot } from './buildSnapshot.ts';
import { described, noteSummary, snapshot, TEMPO } from './fixtures.ts';

const base = {
  playedMs: 5 * 60_000,
  startedAt: '2026-12-02T10:00:00.000Z',
  tempo: TEMPO,
  noteSummary: noteSummary(),
  previous: null,
};

describe('buildSnapshot', () => {
  it('gives a chord instrument minutes and tempo only, even with a note summary', () => {
    const built = buildSnapshot({ ...base, instrument: 'Gitara' });
    expect(built.v).toBe(1);
    expect(built.notes).toEqual({ status: 'minutes-only' });
    expect(built.tempo).toEqual(TEMPO);
    expect(built.change).toBeNull();
    expect(built.suggestion).toEqual({ id: 'other-style' });
  });

  it('gives a one-note instrument without a note summary minutes only', () => {
    expect(buildSnapshot({ ...base, instrument: 'Flet', noteSummary: null }).notes).toEqual({ status: 'minutes-only' });
  });

  it('describes an uncertain session and asks to move closer', () => {
    const built = buildSnapshot({ ...base, instrument: 'Flet', noteSummary: noteSummary({ eventCount: 2, phraseCount: 1 }) });
    expect(built.notes).toEqual({ status: 'uncertain', reason: 'too-few-notes' });
    expect(built.suggestion).toEqual({ id: 'closer-to-phone' });
  });

  it('describes a clear session with its scale and a scale suggestion', () => {
    const summary = noteSummary({ notedMs: 54_000 });
    summary.pitchClassMs = summary.pitchClassMs.map((ms) => (ms > 0 ? 9000 : 0));
    // D never played: C-dur is still the only scale that holds C E F G A H.
    summary.pitchClassMs[2] = 0;
    const built = buildSnapshot({ ...base, playedMs: 130_000, instrument: 'Skrzypce', noteSummary: summary });
    expect(built.notes.status).toBe('described');
    if (built.notes.status !== 'described') return;
    expect(built.notes.scale?.tonic).toBe(0);
    expect(built.suggestion).toEqual({ id: 'add-scale-note', pc: 2 });
  });

  it('compares with the previous session and passes its tempo to the suggestion', () => {
    const previous = {
      startedAt: '2026-12-01T10:00:00.000Z',
      playedMs: 3 * 60_000,
      snapshot: snapshot({ notes: described() }),
    };
    const built = buildSnapshot({ ...base, instrument: 'Gitara', previous });
    expect(built.change?.playedMsDelta).toBe(2 * 60_000);
    expect(built.change?.sinceStartedAt).toBe(previous.startedAt);
    expect(built.suggestion).toEqual({ id: 'other-tempo', bpm: 100 });
  });

  it('is JSON-safe', () => {
    const built = buildSnapshot({ ...base, instrument: 'Flet' });
    expect(JSON.parse(JSON.stringify(built))).toEqual(built);
  });
});
