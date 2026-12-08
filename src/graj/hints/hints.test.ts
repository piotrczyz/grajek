import { describe, expect, it } from 'vitest';
import type { ChordQuality } from '../repertoire/types.ts';
import { chordAt, type ChordInfo } from '../music/sequencer.ts';
import { DEFAULT_PIECE, findStyle } from '../repertoire/index.ts';
import { chordPitchClasses, chordName, keyName, rootPitchClass } from '../music/theory.ts';
import { chordHint, type ChordHint } from './index.ts';
import { SCALES } from './scales.ts';
import { spellNote, writtenKeyName } from './spelling.ts';
import { findTransposition, KNOWN_INSTRUMENTS } from './transpositions.ts';

const QUALITIES: ChordQuality[] = ['maj', 'min', 'dom7'];
const KEYS = Array.from({ length: 12 }, (_, key) => key);
const DEGREES = [1, 2, 3, 4, 5, 6, 7];

const chord = (degree: number, quality: ChordQuality, key: number): ChordInfo => ({
  degree,
  quality,
  key,
  name: chordName(degree, quality, key),
});

function pitched(hint: ChordHint) {
  if (hint.kind !== 'pitched') throw new Error('expected a pitched hint');
  return hint;
}

/** Inverse of the Polish spelling, used to check names against pitch classes. */
const LETTER_PC: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, H: 11 };
function pitchClassOf(name: string): number {
  if (name === 'B') return 10;
  if (name === 'Es') return 3;
  if (name === 'As') return 8;
  const letter = name[0];
  const rest = name.slice(1);
  const accidental = rest === 'is' ? 1 : rest === 'es' ? -1 : rest === '' ? 0 : NaN;
  return (LETTER_PC[letter] + accidental + 12) % 12;
}

describe('chordHint expected cases', () => {
  it('shows concert pitch for a piano in C over a C chord', () => {
    const hint = pitched(chordHint(chord(1, 'maj', 0), 'Pianino'));
    expect(hint.tones).toEqual(['C', 'E', 'G']);
    expect(hint.extras).toEqual(['D', 'A']);
    expect(hint.transposed).toBe(false);
    expect(hint.known).toBe(true);
  });

  it('writes a trumpet in B a tone higher', () => {
    const hint = pitched(chordHint(chord(1, 'maj', 0), 'Trąbka'));
    expect(hint.tones).toEqual(['D', 'Fis', 'A']);
    expect(hint.extras).toEqual(['E', 'H']);
    expect(hint.writtenKey).toBe('D-dur');
    expect(hint.transposed).toBe(true);
    expect(hint.tuning).toBe('strój B');
  });

  it('spells the trumpet G7 as A Cis E G', () => {
    expect(pitched(chordHint(chord(5, 'dom7', 0), 'Trąbka')).tones).toEqual(['A', 'Cis', 'E', 'G']);
  });

  it('writes an alto saxophone a major sixth up', () => {
    const hint = pitched(chordHint(chord(1, 'maj', 0), 'Saksofon altowy'));
    expect(hint.tones).toEqual(['A', 'Cis', 'E']);
    expect(hint.writtenKey).toBe('A-dur');
    expect(hint.tuning).toBe('strój Es');
  });

  it('spells the dominant seventh in Des-dur with flats', () => {
    expect(pitched(chordHint(chord(5, 'dom7', 1), 'Pianino')).tones).toEqual(['As', 'C', 'Es', 'Ges']);
  });

  it('gives a drummer no pitches', () => {
    expect(chordHint(chord(1, 'maj', 0), 'Perkusja')).toEqual({ kind: 'unpitched' });
  });

  it('shows concert pitch and flags an unknown instrument', () => {
    const hint = pitched(chordHint(chord(1, 'maj', 0), 'Inny'));
    expect(hint.known).toBe(false);
    expect(hint.transposed).toBe(false);
    expect(hint.tones).toEqual(['C', 'E', 'G']);
  });

  it('matches names ignoring case and diacritics', () => {
    expect(findTransposition('trabka')).toEqual(findTransposition('Trąbka'));
    expect(findTransposition('  SAKSOFON ALTOWY ')).toEqual(findTransposition('Saksofon altowy'));
    expect(findTransposition('ROG')).toEqual(findTransposition('Róg'));
  });

  it('follows the key of the chord it is given', () => {
    const c = pitched(chordHint(chordAt({ piece: DEFAULT_PIECE, style: findStyle('pop'), key: 0 }, 0), 'Trąbka'));
    const d = pitched(chordHint(chordAt({ piece: DEFAULT_PIECE, style: findStyle('pop'), key: 2 }, 0), 'Trąbka'));
    expect(c.tones).not.toEqual(d.tones);
    expect(d.writtenKey).toBe('E-dur');
  });

  it('never throws on out-of-range input', () => {
    expect(() => chordHint(chord(99, 'maj', 99), 'Pianino')).not.toThrow();
    expect(() => chordHint(chord(-3, 'min', Number.NaN), '')).not.toThrow();
  });
});

describe('transposition table', () => {
  it.each(KNOWN_INSTRUMENTS)('%s: written root is the sounding root plus the shift, in all 12 keys', (instrument) => {
    const transposition = findTransposition(instrument);
    for (const key of KEYS) {
      const hint = chordHint(chord(1, 'maj', key), instrument);
      if (transposition.kind === 'unpitched') {
        expect(hint).toEqual({ kind: 'unpitched' });
        continue;
      }
      const sounding = rootPitchClass(1, key);
      const written = pitched(hint);
      expect(pitchClassOf(written.tones[0])).toBe((sounding + transposition.semitones) % 12);
      expect(written.writtenKey).toBe(writtenKeyName((key + transposition.semitones) % 12));
    }
  });

  it('marks every pitched table entry as known', () => {
    for (const instrument of KNOWN_INSTRUMENTS) {
      const transposition = findTransposition(instrument);
      if (transposition.kind === 'pitched') expect(transposition.known).toBe(true);
    }
  });

  it('writes the key name the same way as the backing track', () => {
    for (const key of KEYS) expect(writtenKeyName(key)).toBe(keyName(key));
  });
});

describe('written tones and extras', () => {
  it.each(KNOWN_INSTRUMENTS.filter((name) => findTransposition(name).kind === 'pitched'))(
    '%s: tones are the chord pitch classes in the written key, extras complete the scale',
    (instrument) => {
      const transposition = findTransposition(instrument);
      if (transposition.kind !== 'pitched') return;
      for (const key of KEYS) {
        for (const quality of QUALITIES) {
          for (const degree of DEGREES) {
            const hint = pitched(chordHint(chord(degree, quality, key), instrument));
            const expected = chordPitchClasses(degree, quality, key).map((pc) => (pc + transposition.semitones) % 12);
            expect(hint.tones.map(pitchClassOf)).toEqual(expected);
            const root = (rootPitchClass(degree, key) + transposition.semitones) % 12;
            const scaleClasses = SCALES[quality].scale.map((offset) => (root + offset) % 12).sort();
            const shown = [...hint.tones, ...hint.extras].map(pitchClassOf).sort();
            expect(shown).toEqual([...new Set(scaleClasses)]);
          }
        }
      }
    },
  );
});

describe('spelling', () => {
  // Diatonic chords of the data: major on I IV V, minor on II III VI, dominant seventh on V.
  const DIATONIC: [number, ChordQuality][] = [
    [1, 'maj'], [4, 'maj'], [5, 'maj'], [2, 'min'], [3, 'min'], [6, 'min'], [5, 'dom7'],
  ];

  it.each(KNOWN_INSTRUMENTS.filter((name) => findTransposition(name).kind === 'pitched'))(
    '%s: a diatonic chord uses each letter at most once, in all 12 keys',
    (instrument) => {
      for (const key of KEYS) {
        for (const [degree, quality] of DIATONIC) {
          const hint = pitched(chordHint(chord(degree, quality, key), instrument));
          const letters = [...hint.tones, ...hint.extras].map((name) => (name === 'B' ? 'H' : name[0]));
          expect(new Set(letters).size, `${instrument} key ${key} degree ${degree} ${quality}: ${hint.tones}`).toBe(letters.length);
        }
      }
    },
  );

  it('uses each letter at most once in the chord tones of every key and quality on every degree', () => {
    for (const key of KEYS) {
      for (const quality of QUALITIES) {
        for (const degree of DEGREES) {
          const { tones } = pitched(chordHint(chord(degree, quality, key), 'Pianino'));
          const letters = tones.map((name) => (name === 'B' ? 'H' : name[0]));
          expect(new Set(letters).size, `key ${key} degree ${degree} ${quality}: ${tones}`).toBe(tones.length);
        }
      }
    }
  });

  it('spells the major scale of every key with seven different letters', () => {
    for (const tonic of KEYS) {
      const names = [0, 2, 4, 5, 7, 9, 11].map((offset) => spellNote(tonic + offset, tonic));
      expect(new Set(names.map((name) => (name === 'B' ? 'H' : name[0]))).size).toBe(7);
    }
  });

  it('uses the key flat or sharp set for notes outside the scale', () => {
    expect(spellNote(10, 0)).toBe('B');
    expect(spellNote(1, 2)).toBe('Cis');
    expect(spellNote(6, 1)).toBe('Ges');
  });
});
