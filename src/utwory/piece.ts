/**
 * A player's own piece: one melody line as it is written on the page (ADR 0007).
 * Pitches are the WRITTEN ones; the instrument the page is for says how they
 * sound. Pure data and functions, so every edit is a new object.
 */
import { findTransposition } from '../graj/hints/transpositions.ts';

/** Quarter note. Divides into 32nds and triplets without fractions. */
export const TICKS_PER_QUARTER = 48;

export const VALUES = ['w', 'h', 'q', '8', '16', '32'] as const;
export type NoteValue = (typeof VALUES)[number];

export const STEPS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'] as const;
export type Step = (typeof STEPS)[number];

export interface Pitch {
  step: Step;
  /** -2..2, sharps positive. Always explicit: the key signature is already applied. */
  alter: number;
  octave: number;
}

export interface Item {
  /** null = a rest. */
  pitch: Pitch | null;
  value: NoteValue;
  dots: 0 | 1 | 2;
  /** One of three notes played in the time of two. */
  triplet?: boolean;
  /** Tied to the next note of the same pitch. */
  tie?: boolean;
}

export type Bar = Item[];

export interface Piece {
  id: string;
  title: string;
  /** ISO time. */
  createdAt: string;
  /** Name of the instrument the page is written for. */
  instrument: string;
  beats: number;
  beatType: number;
  /** Key signature: sharps positive, flats negative. */
  fifths: number;
  clef: 'treble' | 'bass';
  bars: Bar[];
}

export interface Place {
  bar: number;
  item: number;
}

const VALUE_TICKS: Record<NoteValue, number> = { w: 192, h: 96, q: 48, '8': 24, '16': 12, '32': 6 };
const STEP_SEMITONES: Record<Step, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const DOT_FACTOR = [1, 1.5, 1.75] as const;

export function itemTicks(item: Pick<Item, 'value' | 'dots' | 'triplet'>): number {
  const ticks = VALUE_TICKS[item.value] * DOT_FACTOR[item.dots];
  return item.triplet ? (ticks * 2) / 3 : ticks;
}

export const barTicks = (bar: Bar): number => bar.reduce((sum, item) => sum + itemTicks(item), 0);

/** How long a full bar should be. */
export const meterTicks = (piece: Pick<Piece, 'beats' | 'beatType'>): number => (piece.beats * 192) / piece.beatType;

/** The metronome beat: a dotted quarter in 6/8, 9/8 and 12/8, otherwise the lower number of the meter. */
export function beatTicks({ beats, beatType }: Pick<Piece, 'beats' | 'beatType'>): number {
  const compound = beatType === 8 && beats > 3 && beats % 3 === 0;
  return compound ? 72 : 192 / beatType;
}

/**
 * Bars whose notes do not add up to the meter: the sign of a misread page.
 * A shorter first bar is an upbeat, and then the last one may be shorter too.
 */
export function wrongBars(piece: Piece): number[] {
  const full = meterTicks(piece);
  const upbeat = piece.bars.length > 0 && barTicks(piece.bars[0]) < full;
  return piece.bars.flatMap((bar, index) => {
    const ticks = barTicks(bar);
    if (Math.abs(ticks - full) < 0.01) return [];
    if (ticks < full && (index === 0 || (upbeat && index === piece.bars.length - 1))) return [];
    return [index];
  });
}

export const writtenMidi = (pitch: Pitch): number =>
  (pitch.octave + 1) * 12 + STEP_SEMITONES[pitch.step] + pitch.alter;

/** What to subtract from a written note to get the sounding one. */
export function transpositionOf(instrument: string): number {
  const found = findTransposition(instrument);
  return found.kind === 'pitched' ? found.semitones : 0;
}

const ACCIDENTALS: Record<number, string> = { [-2]: '𝄫', [-1]: '♭', 0: '', 1: '♯', 2: '𝄪' };
export const pitchName = (pitch: Pitch): string => `${pitch.step === 'B' ? 'H' : pitch.step}${ACCIDENTALS[pitch.alter] ?? ''}`;

const SHARP_ORDER: Step[] = ['F', 'C', 'G', 'D', 'A', 'E', 'B'];

/** What the key signature does to a step. */
export function keyAlter(fifths: number, step: Step): number {
  const at = SHARP_ORDER.indexOf(step);
  if (fifths > 0) return at < fifths ? 1 : 0;
  return 6 - at < -fifths ? -1 : 0;
}

const LOWEST = 1 * 7;
const HIGHEST = 7 * 7 + 6;

/** One line or space up or down, following the key signature. */
export function movePitch(pitch: Pitch, by: number, fifths: number): Pitch {
  const index = Math.min(HIGHEST, Math.max(LOWEST, pitch.octave * 7 + STEPS.indexOf(pitch.step) + by));
  const step = STEPS[index % 7];
  return { step, octave: Math.floor(index / 7), alter: keyAlter(fifths, step) };
}

/** Places of all notes and rests in playing order. */
export const places = (piece: Piece): Place[] =>
  piece.bars.flatMap((bar, b) => bar.map((_, i) => ({ bar: b, item: i })));

export const itemAt = (piece: Piece, place: Place | null): Item | null =>
  place ? (piece.bars[place.bar]?.[place.item] ?? null) : null;

function withBar(piece: Piece, index: number, bar: Bar): Piece {
  return { ...piece, bars: piece.bars.map((old, i) => (i === index ? bar : old)) };
}

export function changeItem(piece: Piece, place: Place, change: Partial<Item>): Piece {
  return withBar(
    piece,
    place.bar,
    piece.bars[place.bar].map((item, i) => (i === place.item ? { ...item, ...change } : item)),
  );
}

/** Adds a copy of the item right after it. */
export function addAfter(piece: Piece, place: Place): Piece {
  const bar = piece.bars[place.bar];
  const copy = { ...bar[place.item], tie: false };
  return withBar(piece, place.bar, [...bar.slice(0, place.item + 1), copy, ...bar.slice(place.item + 1)]);
}

/** Adds a bar of rests, one per beat, after bar `index`. */
export function addBarAfter(piece: Piece, index: number): Piece {
  const value: NoteValue = piece.beatType === 8 ? '8' : piece.beatType === 2 ? 'h' : 'q';
  const bar: Bar = Array.from({ length: piece.beats }, () => ({ pitch: null, value, dots: 0 }));
  return { ...piece, bars: [...piece.bars.slice(0, index + 1), bar, ...piece.bars.slice(index + 1)] };
}

/** Removes the item; a bar left empty goes too. The last item of a piece stays. */
export function removeItem(piece: Piece, place: Place): Piece {
  if (places(piece).length <= 1) return piece;
  const bar = piece.bars[place.bar].filter((_, i) => i !== place.item);
  if (bar.length > 0) return withBar(piece, place.bar, bar);
  return { ...piece, bars: piece.bars.filter((_, i) => i !== place.bar) };
}
