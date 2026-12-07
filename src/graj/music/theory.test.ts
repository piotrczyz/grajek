import { describe, expect, it } from 'vitest';
import {
  BASS_HIGH,
  BASS_LOW,
  bassNote,
  chordName,
  clampKey,
  clampTempo,
  keyName,
  midiNoteName,
  pitchClassName,
  rootPitchClass,
  VOICING_HIGH,
  VOICING_LOW,
  voiceChord,
} from './theory.ts';

describe('transposition', () => {
  it('maps scale degrees to pitch classes and shifts them by the key', () => {
    expect(rootPitchClass(1, 0)).toBe(0);
    expect(rootPitchClass(5, 0)).toBe(7);
    expect(rootPitchClass(5, 5)).toBe(0);
    expect(rootPitchClass(1, 11)).toBe(11);
  });

  it('voices chords as MIDI notes of the right pitch classes', () => {
    expect(voiceChord(1, 'maj', 0)).toEqual([55, 60, 64]);
    expect(voiceChord(5, 'dom7', 0)).toEqual([55, 59, 62, 65]);
    expect(voiceChord(1, 'min', 2).map((n) => n % 12)).toEqual([...new Set(voiceChord(1, 'min', 2).map((n) => n % 12))]);
  });

  it('keeps every voicing inside the register window in all 12 keys', () => {
    for (let key = 0; key <= 11; key += 1) {
      for (const notes of [voiceChord(1, 'maj', key), voiceChord(5, 'dom7', key), voiceChord(4, 'min', key)]) {
        for (const note of notes) {
          expect(note).toBeGreaterThanOrEqual(VOICING_LOW);
          expect(note).toBeLessThanOrEqual(VOICING_HIGH);
        }
      }
      for (const tone of ['root', 'fifth'] as const) {
        const note = bassNote(1, key, tone);
        expect(note).toBeGreaterThanOrEqual(BASS_LOW);
        expect(note).toBeLessThanOrEqual(BASS_HIGH);
      }
      expect(bassNote(5, key, 'octave') - bassNote(5, key, 'root')).toBe(12);
    }
  });
});

describe('names', () => {
  it('names chords, transposed with the key', () => {
    expect(chordName(1, 'maj', 0)).toBe('C');
    expect(chordName(5, 'dom7', 0)).toBe('G7');
    expect(chordName(5, 'dom7', 2)).toBe('A7');
    expect(chordName(1, 'min', 9)).toBe('Am');
  });

  it('uses Polish major-key names', () => {
    expect(Array.from({ length: 12 }, (_, key) => keyName(key))).toEqual([
      'C-dur', 'Des-dur', 'D-dur', 'Es-dur', 'E-dur', 'F-dur', 'Fis-dur', 'G-dur', 'As-dur', 'A-dur', 'B-dur', 'H-dur',
    ]);
  });
});

describe('clamping', () => {
  it('keeps tempo in 60-140 in steps of 5', () => {
    expect(clampTempo(100)).toBe(100);
    expect(clampTempo(102)).toBe(100);
    expect(clampTempo(103)).toBe(105);
    expect(clampTempo(10)).toBe(60);
    expect(clampTempo(500)).toBe(140);
    expect(clampTempo(Number.NaN)).toBe(60);
  });

  it('keeps the key in 0-11', () => {
    expect(clampKey(-3)).toBe(0);
    expect(clampKey(12)).toBe(11);
    expect(clampKey(4.4)).toBe(4);
    expect(clampKey(Number.NaN)).toBe(0);
  });
});

describe('note names', () => {
  it('names pitch classes with the Polish root names', () => {
    expect([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(pitchClassName)).toEqual([
      'C', 'Des', 'D', 'Es', 'E', 'F', 'Fis', 'G', 'As', 'A', 'B', 'H',
    ]);
    expect(pitchClassName(12)).toBe('C');
    expect(pitchClassName(-1)).toBe('H');
  });

  it('names MIDI notes with the scientific octave', () => {
    expect(midiNoteName(60)).toBe('C4');
    expect(midiNoteName(61)).toBe('Des4');
    expect(midiNoteName(69)).toBe('A4');
    expect(midiNoteName(71)).toBe('H4');
    expect(midiNoteName(72)).toBe('C5');
    expect(midiNoteName(59)).toBe('H3');
    expect(midiNoteName(0)).toBe('C-1');
  });

  it('agrees with the key names', () => {
    for (let key = 0; key < 12; key += 1) expect(keyName(key)).toBe(`${pitchClassName(key)}-dur`);
  });
});
