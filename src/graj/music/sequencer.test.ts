import { describe, expect, it } from 'vitest';
import { DEFAULT_PIECE, findStyle } from '../repertoire/index.ts';
import {
  chordAt,
  createSequencer,
  progressionSteps,
  stepEvents,
  stepsPerBar,
  type SequenceConfig,
} from './sequencer.ts';

const config = (styleId: string, key = 0): SequenceConfig => ({
  piece: DEFAULT_PIECE,
  style: findStyle(styleId),
  key,
});

describe('stepEvents', () => {
  it('starts a pad on the first step of a chord and the beat-one bass and kick with it', () => {
    const events = stepEvents(config('pop'), 0);
    const pad = events.filter((event) => event.voice === 'pad');
    expect(pad.map((event) => event.midi)).toEqual([55, 60, 64]);
    expect(pad[0].durationBeats).toBe(4);
    expect(events.some((event) => event.voice === 'bass' && event.midi === 48)).toBe(true);
    expect(events.some((event) => event.voice === 'kick' && event.midi === null)).toBe(true);
  });

  it('keeps chord-hit velocities adding up to the style velocity', () => {
    const pad = stepEvents(config('pop'), 0).filter((event) => event.voice === 'pad');
    expect(pad.reduce((sum, event) => sum + event.velocity, 0)).toBeCloseTo(findStyle('pop').pad.velocity);
  });

  it('is deterministic', () => {
    expect(stepEvents(config('ska', 3), 11)).toEqual(stepEvents(config('ska', 3), 11));
  });

  it('transposes every voice with the key', () => {
    const base = stepEvents(config('pop'), 0).filter((event) => event.midi !== null);
    const shifted = stepEvents(config('pop', 2), 0).filter((event) => event.midi !== null);
    expect(shifted.map((event) => (event.midi as number) % 12).sort()).toEqual(
      base.map((event) => ((event.midi as number) + 2) % 12).sort(),
    );
  });
});

describe('looping and chords', () => {
  it('loops the progression forever', () => {
    const total = progressionSteps(DEFAULT_PIECE);
    expect(total).toBe(4 * 8);
    expect(stepEvents(config('pop'), 5)).toEqual(stepEvents(config('pop'), 5 + total * 3));
  });

  it('reports the chord sounding at a step', () => {
    const perBar = stepsPerBar(DEFAULT_PIECE);
    expect(chordAt(config('pop'), 0).name).toBe('C');
    expect(chordAt(config('pop'), perBar).name).toBe('G7');
    expect(chordAt(config('pop'), perBar + 3).name).toBe('G7');
    expect(chordAt(config('pop'), perBar + 4).name).toBe('C');
    expect(chordAt(config('pop', 2), perBar).name).toBe('A7');
    expect(chordAt(config('pop'), progressionSteps(DEFAULT_PIECE) + perBar).name).toBe('G7');
  });
});

describe('createSequencer', () => {
  const run = (sequencer: ReturnType<typeof createSequencer>, count: number) =>
    Array.from({ length: count }, () => sequencer.next());

  it('counts steps and flags bar lines', () => {
    const results = run(createSequencer({ styleId: 'pop', bpm: 100, key: 0 }), 17);
    expect(results.map((r) => r.step)).toEqual(Array.from({ length: 17 }, (_, i) => i));
    expect(results.filter((r) => r.barStart).map((r) => r.step)).toEqual([0, 8, 16]);
  });

  it('applies a key or style change from the next bar line', () => {
    const sequencer = createSequencer({ styleId: 'pop', bpm: 100, key: 0 });
    run(sequencer, 3);
    sequencer.setKey(2);
    sequencer.setStyle('ska');
    const rest = run(sequencer, 8);
    // steps 3..10: the change shows from step 8
    expect(rest.slice(0, 5).every((r) => r.settings.key === 0 && r.settings.styleId === 'pop')).toBe(true);
    expect(rest.slice(5).every((r) => r.settings.key === 2 && r.settings.styleId === 'ska')).toBe(true);
    expect(rest[5].chord.name).toBe('A7');
  });

  it('applies a tempo change from the very next step', () => {
    const sequencer = createSequencer({ styleId: 'pop', bpm: 100, key: 0 });
    run(sequencer, 3);
    sequencer.setTempo(120);
    expect(run(sequencer, 1)[0].settings.bpm).toBe(120);
  });

  it('clamps out-of-range values and unknown styles', () => {
    const sequencer = createSequencer({ styleId: 'pop', bpm: 100, key: 0 });
    sequencer.setTempo(900);
    sequencer.setKey(40);
    sequencer.setStyle('nope');
    expect(sequencer.pending()).toEqual({ styleId: 'ballada', bpm: 140, key: 11 });
  });

  it('starting at a bar line gives the same events and chords as a default one after that many steps', () => {
    const settings = { styleId: 'pop', bpm: 100, key: 0 };
    const reference = run(createSequencer(settings), 8 * 3 + 8);
    const started = run(createSequencer(settings, DEFAULT_PIECE, undefined, 8 * 3), 8);
    expect(started.map((r) => r.step)).toEqual(reference.slice(24).map((r) => r.step));
    expect(started.map((r) => r.chord.name)).toEqual(reference.slice(24).map((r) => r.chord.name));
    expect(started.map((r) => r.events)).toEqual(reference.slice(24).map((r) => r.events));
    expect(started[0].barStart).toBe(true);
  });

  it('seek to a bar line continues on that bar', () => {
    const sequencer = createSequencer({ styleId: 'pop', bpm: 100, key: 0 });
    run(sequencer, 5);
    sequencer.seek(8);
    const after = run(sequencer, 3);
    expect(after.map((r) => r.step)).toEqual([8, 9, 10]);
    expect(after[0].barStart).toBe(true);
    expect(after[0].chord.name).toBe('G7');
  });
});

describe('answer game layer', () => {
  const settings = { styleId: 'pop', bpm: 100, key: 0 };
  const perBar = stepsPerBar(DEFAULT_PIECE);
  const run = (sequencer: ReturnType<typeof createSequencer>, steps: number) =>
    Array.from({ length: steps }, () => sequencer.next());

  it('with the game off the output equals the plain step events and turn is null', () => {
    const results = run(createSequencer(settings, DEFAULT_PIECE, () => 0.5), perBar * 4);
    results.forEach((result) => {
      expect(result.turn).toBeNull();
      expect(result.events).toEqual(stepEvents(config('pop'), result.step));
    });
  });

  it('adopts the game on the next bar line, alternating call and answer from a call', () => {
    const sequencer = createSequencer(settings, DEFAULT_PIECE, () => 0.5);
    run(sequencer, 3);
    sequencer.setGame(true);
    const rest = run(sequencer, perBar - 3 + perBar * 4);
    rest.slice(0, perBar - 3).forEach((result) => expect(result.turn).toBeNull());
    const turns = rest.slice(perBar - 3).map((result) => result.turn);
    const expected = ['call', 'answer', 'call', 'answer'].flatMap((turn) => Array<string>(perBar).fill(turn));
    expect(turns).toEqual(expected);
  });

  it('plays lead events only in call bars and turns the game off at the next bar line', () => {
    const sequencer = createSequencer(settings, DEFAULT_PIECE, () => 0.4);
    sequencer.setGame(true);
    const results = run(sequencer, perBar * 4);
    results.forEach((result) => {
      const lead = result.events.filter((event) => event.voice === 'lead');
      if (result.turn === 'answer') expect(lead).toEqual([]);
    });
    const calls = results.filter((result) => result.turn === 'call');
    expect(calls.some((result) => result.events.some((event) => event.voice === 'lead'))).toBe(true);
    sequencer.setGame(false);
    const after = run(sequencer, perBar * 2);
    after.forEach((result) => {
      expect(result.turn).toBeNull();
      expect(result.events.some((event) => event.voice === 'lead')).toBe(false);
    });
  });
});
