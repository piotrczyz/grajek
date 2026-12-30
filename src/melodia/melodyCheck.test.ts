import { describe, expect, it, vi } from 'vitest';
import { MELODIES, type NoteEvent } from '../spike-nuty/logic/index.ts';
import { gradeLeniently } from './lenientGrading.ts';
import * as copy from './copy.ts';
import { CHECK_MELODIES, checkInstruments, describeCheck, RECOGNITION_MIN, transpositionFor } from './melodyCheck.ts';

// The estimate can be forced per test; by default the real one runs.
const estimate = vi.hoisted(() => ({ forced: undefined as number | null | undefined }));
vi.mock('../spike-nuty/telemetry/record.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../spike-nuty/telemetry/record.ts')>();
  return {
    ...actual,
    attemptDetails: (input: Parameters<typeof actual.attemptDetails>[0]) => {
      const details = actual.attemptDetails(input);
      if (estimate.forced === undefined) return details;
      return { ...details, estimate: { ...details.estimate, estimatedAccuracy: estimate.forced } };
    },
  };
});

const melody = CHECK_MELODIES[1];
const BPM = 60;
const EIGHTH = 500;

function event(midi: number, startMs: number, durationMs: number): NoteEvent {
  return {
    midi,
    startMs,
    durationMs,
    meanCents: 2,
    frames: 20,
    suspectOctave: 0,
    suspectTwelfth: 0,
    meanClarity: 0.95,
    meanLevelDb: -21,
  };
}

function perfect(): NoteEvent[] {
  return melody.notes.map((n) => event(n.midi, n.startEighth * EIGHTH + 20, n.durationEighths * EIGHTH - 60));
}

function describeEvents(events: NoteEvent[]) {
  const checked = gradeLeniently(melody, events, BPM);
  return describeCheck({ graded: checked.graded, recording: { events: checked.events, bpm: BPM }, ended: 'complete' });
}

describe('CHECK_MELODIES', () => {
  it('offers Wlazł kotek and Panie Janie only, in that order', () => {
    expect(CHECK_MELODIES.map((m) => m.id)).toEqual(['wlazl-kotek', 'panie-janie']);
    expect(CHECK_MELODIES.every((m) => MELODIES.includes(m))).toBe(true);
  });
});

describe('transpositionFor', () => {
  it('reads Klarnet and Trąbka (any case) as B♭ instruments and everything else as C', () => {
    expect(transpositionFor('Klarnet')).toBe('clarinet-bb');
    expect(transpositionFor('klarnet basowy')).toBe('clarinet-bb');
    expect(transpositionFor('Trąbka')).toBe('clarinet-bb');
    expect(transpositionFor('TRĄBKA')).toBe('clarinet-bb');
    expect(transpositionFor('Pianino')).toBe('c');
    expect(transpositionFor('Inny')).toBe('c');
  });
});

describe('checkInstruments', () => {
  it('is the Graj list without Perkusja', () => {
    const names = checkInstruments(['Perkusja', 'Klarnet']).map((c) => c.name);
    expect(names).not.toContain('Perkusja');
    expect(names[0]).toBe('Klarnet');
    expect(names).toContain('Pianino');
    expect(names.at(-1)).toBe('Inny');
  });
});

describe('describeCheck', () => {
  it('says the playing was not recognized when no note was heard', () => {
    expect(describeEvents([])).toEqual({ kind: 'not-recognized' });
  });

  it('describes a faithful playing in words without a percent', () => {
    const result = describeEvents(perfect());
    expect(result).toMatchObject({ kind: 'checked', matched: melody.notes.length, total: melody.notes.length, differing: [] });
    if (result.kind !== 'checked') throw new Error('unreachable');
    expect(result.summary).toBe(`Trafione dźwięki: ${melody.notes.length} z ${melody.notes.length}.`);
    expect(result.summary).not.toMatch(/%|Wynik/);
  });

  it('lists the notes that differed with number, name and what happened', () => {
    const events = perfect();
    events[1] = event(events[1].midi + 1, events[1].startMs, events[1].durationMs); // another note
    events.splice(3, 1); // missing
    const result = describeEvents(events);
    if (result.kind !== 'checked') throw new Error(`expected checked, got ${result.kind}`);
    const whats = result.differing.map((d) => d.what);
    expect(whats.some((w) => w.startsWith('inna nuta'))).toBe(true);
    expect(whats).toContain('nie było jej');
    expect(result.differing[0]).toMatchObject({ nr: 2 });
    expect(result.differing.every((d) => d.name !== '')).toBe(true);
    expect(result.matched).toBe(melody.notes.length - 2);
    expect(result.summary).toContain(`Trafione dźwięki: ${melody.notes.length - 2} z ${melody.notes.length}.`);
    expect(result.summary).not.toMatch(/%|Wynik/);
  });

  it('counts late notes as hits and gives one rhythm hint', () => {
    const events = perfect();
    events[2].startMs += 850;
    events[2].durationMs = 150;
    const result = describeEvents(events);
    expect(result).toMatchObject({ kind: 'checked', matched: melody.notes.length, differing: [] });
    if (result.kind !== 'checked') throw new Error('unreachable');
    expect(result.summary).toBe(`Trafione dźwięki: ${melody.notes.length} z ${melody.notes.length}.`);
    expect(result.rhythmHint).toContain('1 nuta za późno');
  });

  it('does not judge when the recognition estimate is below the threshold', () => {
    estimate.forced = RECOGNITION_MIN - 0.01;
    try {
      expect(describeEvents(perfect())).toEqual({ kind: 'not-recognized' });
      estimate.forced = RECOGNITION_MIN;
      expect(describeEvents(perfect()).kind).toBe('checked');
      estimate.forced = null;
      expect(describeEvents(perfect())).toEqual({ kind: 'not-recognized' });
    } finally {
      estimate.forced = undefined;
    }
  });
});

describe('copy', () => {
  it('has Polish plurals and never shows a percent score', () => {
    expect(copy.plural(1, 'nuta', 'nuty', 'nut')).toBe('nuta');
    expect(copy.plural(3, 'nuta', 'nuty', 'nut')).toBe('nuty');
    expect(copy.plural(12, 'nuta', 'nuty', 'nut')).toBe('nut');
    expect(copy.plural(22, 'nuta', 'nuty', 'nut')).toBe('nuty');
    const text = [copy.NOT_RECOGNIZED, copy.NOT_RECOGNIZED_TIP, String(copy.rhythmHint(1, 2)), ...copy.LEGEND.map(([, t]) => t), ...Object.values(copy.WHAT)].join(' ');
    expect(text).not.toMatch(/%|Wynik/);
  });
});
