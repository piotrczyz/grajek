/** Pure music theory for the backing track: no Web Audio, no React. */
import type { ChordQuality } from '../repertoire/types.ts';

export const MIN_BPM = 60;
export const MAX_BPM = 140;
export const BPM_STEP = 5;
export const MIN_KEY = 0;
export const MAX_KEY = 11;

/** Pad and comp chords are always placed inside this MIDI window (one octave), whatever the key. */
export const VOICING_LOW = 55;
export const VOICING_HIGH = 66;
/** Bass notes live in this window (E2-Eb3). */
export const BASS_LOW = 40;
export const BASS_HIGH = 51;

const MAJOR_SCALE = [0, 2, 4, 5, 7, 9, 11];
const QUALITY_TONES: Record<ChordQuality, readonly number[]> = {
  maj: [0, 4, 7],
  min: [0, 3, 7],
  dom7: [0, 4, 7, 10],
};
const QUALITY_SUFFIX: Record<ChordQuality, string> = { maj: '', min: 'm', dom7: '7' };

const ROOT_NAMES = ['C', 'Des', 'D', 'Es', 'E', 'F', 'Fis', 'G', 'As', 'A', 'B', 'H'];
const KEY_NAMES = ROOT_NAMES.map((name) => `${name}-dur`);

const mod = (n: number, m: number) => ((n % m) + m) % m;

export function clampKey(key: number): number {
  if (!Number.isFinite(key)) return MIN_KEY;
  return Math.min(MAX_KEY, Math.max(MIN_KEY, Math.round(key)));
}

/** Rounds to the nearest 5 BPM and keeps it in 60-140. */
export function clampTempo(bpm: number): number {
  if (!Number.isFinite(bpm)) return MIN_BPM;
  const stepped = Math.round(bpm / BPM_STEP) * BPM_STEP;
  return Math.min(MAX_BPM, Math.max(MIN_BPM, stepped));
}

/** Pitch class (0-11, C = 0) of a scale degree in a major key shifted by `key` semitones. */
export function rootPitchClass(degree: number, key: number): number {
  return mod(MAJOR_SCALE[mod(degree - 1, 7)] + clampKey(key), 12);
}

export function chordPitchClasses(degree: number, quality: ChordQuality, key: number): number[] {
  const root = rootPitchClass(degree, key);
  return QUALITY_TONES[quality].map((tone) => mod(root + tone, 12));
}

/** Places a pitch class inside the window `[low, low + 12)`. */
function inWindow(pitchClass: number, low: number): number {
  return low + mod(pitchClass - low, 12);
}

/** MIDI notes of a chord, every note inside the fixed voicing window, ascending. */
export function voiceChord(degree: number, quality: ChordQuality, key: number): number[] {
  return chordPitchClasses(degree, quality, key)
    .map((pitchClass) => inWindow(pitchClass, VOICING_LOW))
    .sort((a, b) => a - b);
}

/** MIDI note of the bass for a chord, inside the fixed bass window. */
export function bassNote(degree: number, key: number, tone: 'root' | 'fifth' | 'octave'): number {
  const root = rootPitchClass(degree, key);
  if (tone === 'fifth') return inWindow(root + 7, BASS_LOW);
  const low = inWindow(root, BASS_LOW);
  return tone === 'octave' ? low + 12 : low;
}

export function chordName(degree: number, quality: ChordQuality, key: number): string {
  return `${ROOT_NAMES[rootPitchClass(degree, key)]}${QUALITY_SUFFIX[quality]}`;
}

/** Polish major-key name of a transposition: 0 is "C-dur", 1 "Des-dur", 11 "H-dur". */
export function keyName(key: number): string {
  return KEY_NAMES[clampKey(key)];
}

/** Polish root name of a pitch class at sounding pitch: 0 is "C", 1 "Des", 11 "H". */
export function pitchClassName(pc: number): string {
  return ROOT_NAMES[mod(Math.round(pc), 12)];
}

/** Name with scientific octave of a MIDI note: 60 is "C4", 61 "Des4", 71 "H4". */
export function midiNoteName(midi: number): string {
  const rounded = Math.round(midi);
  return `${pitchClassName(rounded)}${Math.floor(rounded / 12) - 1}`;
}
