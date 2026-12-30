import { describe, expect, it } from 'vitest';
import { addAfter, addBarAfter, barTicks, beatTicks, changeItem, itemTicks, keyAlter, meterTicks, movePitch, pitchName, removeItem, wrongBars, writtenMidi, type Item, type Piece, type Pitch } from './piece.ts';
import { timeline } from './player.ts';

const pitch = (step: Pitch['step'], octave = 4, alter = 0): Pitch => ({ step, octave, alter });
const note = (p: Pitch | null, value: Item['value'] = 'q', more: Partial<Item> = {}): Item => ({ pitch: p, value, dots: 0, ...more });
const piece = (bars: Item[][], more: Partial<Piece> = {}): Piece => ({
  id: 'p', title: 'P', createdAt: '2026-12-30T10:00:00.000Z', instrument: 'Flet', beats: 3, beatType: 4, fifths: 0, clef: 'treble', bars, ...more,
});
const full = [note(pitch('C')), note(pitch('D')), note(pitch('E'))];

describe('lengths', () => {
  it('counts dots and triplets', () => {
    expect(itemTicks(note(null, 'q', { dots: 1 }))).toBe(72);
    expect(itemTicks(note(null, 'h', { dots: 2 }))).toBe(168);
    expect(barTicks([1, 2, 3].map(() => note(null, '8', { triplet: true })))).toBe(48);
  });

  it('beats in dotted quarters in 6/8 but in eighths in 3/8', () => {
    expect(beatTicks({ beats: 6, beatType: 8 })).toBe(72);
    expect(beatTicks({ beats: 3, beatType: 8 })).toBe(24);
    expect(meterTicks({ beats: 6, beatType: 8 })).toBe(144);
  });

  it('points at bars that do not add up, but not at an upbeat and its last bar', () => {
    const short = [note(pitch('C'))];
    expect(wrongBars(piece([full, short, full]))).toEqual([1]);
    expect(wrongBars(piece([short, full, short]))).toEqual([]);
    expect(wrongBars(piece([full, full, short]))).toEqual([2]);
    expect(wrongBars(piece([[...full, note(null)], full]))).toEqual([0]);
  });
});

describe('pitches', () => {
  it('moves by step within the key signature', () => {
    expect(movePitch(pitch('E'), 1, 1)).toEqual(pitch('F', 4, 1));
    expect(movePitch(pitch('C', 5), -1, -2)).toEqual(pitch('B', 4, -1));
    expect(movePitch(pitch('B'), 1, 0)).toEqual(pitch('C', 5));
  });

  it('knows the key signatures', () => {
    expect(['F', 'C', 'G'].map((s) => keyAlter(2, s as Pitch['step']))).toEqual([1, 1, 0]);
    expect(['B', 'E', 'A'].map((s) => keyAlter(-2, s as Pitch['step']))).toEqual([-1, -1, 0]);
  });

  it('uses Polish names and MIDI numbers', () => {
    expect(pitchName(pitch('B'))).toBe('H');
    expect(writtenMidi(pitch('A'))).toBe(69);
    expect(writtenMidi(pitch('B', 3, -1))).toBe(58);
  });
});

describe('edits', () => {
  it('changes, adds and removes without touching the old piece', () => {
    const before = piece([full, full]);
    expect(changeItem(before, { bar: 1, item: 0 }, { value: 'h' }).bars[1][0].value).toBe('h');
    expect(addAfter(before, { bar: 0, item: 0 }).bars[0]).toHaveLength(4);
    expect(addBarAfter(before, 0).bars[1]).toEqual([note(null), note(null), note(null)]);
    expect(removeItem(piece([full, [note(null)]]), { bar: 1, item: 0 }).bars).toHaveLength(1);
    expect(before.bars).toEqual([full, full]);
  });

  it('keeps the last item of a piece', () => {
    const one = piece([[note(null)]]);
    expect(removeItem(one, { bar: 0, item: 0 })).toBe(one);
  });
});

describe('timeline', () => {
  it('sounds a trumpet part a tone lower than written', () => {
    expect(timeline(piece([full], { instrument: 'Trąbka' })).notes.map((n) => n.midi)).toEqual([58, 60, 62]);
  });

  it('counts one bar in, and up to an upbeat', () => {
    const plain = timeline(piece([full, full]), { countIn: true });
    expect(plain.clicks.filter((c) => c.countIn).map((c) => c.countIn)).toEqual([1, 2, 3]);
    expect(plain.notes[0].at).toBe(144);
    const upbeat = timeline(piece([[note(pitch('C'))], full]), { countIn: true });
    expect(upbeat.clicks.filter((c) => c.countIn).map((c) => c.countIn)).toEqual([1, 2, 3, 1, 2]);
    expect(upbeat.notes[0].at).toBe(240);
    expect(upbeat.clicks.filter((c) => c.countIn === null).map((c) => c.accent)).toEqual([false, true, false, false]);
  });

  it('joins tied notes of one pitch into one sound', () => {
    const tied = timeline(piece([[note(pitch('C'), 'h'), note(pitch('C'), 'q', { tie: true })], full]));
    expect(tied.notes.map((n) => n.midi)).toEqual([60, 60, null, 62, 64]);
    expect(tied.notes[1].soundTicks).toBe(96);
  });

  it('starts from the chosen bar', () => {
    const { notes, end } = timeline(piece([full, full]), { fromBar: 1 });
    expect(notes[0]).toMatchObject({ place: { bar: 1, item: 0 }, at: 0 });
    expect(end).toBe(144);
  });
});
