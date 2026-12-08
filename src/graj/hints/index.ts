/**
 * Which notes fit the current chord, written for the player's instrument.
 * Pure: no React, no Web Audio. The sounding chord and key come from the
 * sequencer; the instrument decides the transposition.
 */
import type { ChordInfo } from '../music/sequencer.ts';
import { clampKey, rootPitchClass } from '../music/theory.ts';
import { extraOffsets, SCALES } from './scales.ts';
import { spellNote, writtenKeyName } from './spelling.ts';
import { findTransposition } from './transpositions.ts';

export type ChordHint =
  | { kind: 'unpitched' }
  | {
      kind: 'pitched';
      /** Chord tones, root first, as written for the instrument. */
      tones: string[];
      /** Further scale notes that fit, as written for the instrument. */
      extras: string[];
      /** Written key, e.g. "D-dur". */
      writtenKey: string;
      /** The written notes differ from the sounding ones. */
      transposed: boolean;
      /** False when the instrument is not in the table: concert pitch is shown. */
      known: boolean;
      /** E.g. "strój B"; only for a transposing instrument. */
      tuning?: string;
    };

const mod = (n: number, m: number) => ((n % m) + m) % m;

export function chordHint(chord: ChordInfo, instrument: string): ChordHint {
  const transposition = findTransposition(instrument);
  if (transposition.kind === 'unpitched') return { kind: 'unpitched' };

  const { semitones, tuning, known } = transposition;
  const key = clampKey(chord.key);
  const writtenKey = mod(key + semitones, 12);
  const writtenRoot = mod(rootPitchClass(chord.degree, key) + semitones, 12);
  const scale = SCALES[chord.quality];
  const spell = (offsets: readonly number[]) => offsets.map((offset) => spellNote(writtenRoot + offset, writtenKey));

  return {
    kind: 'pitched',
    tones: spell(scale.tones),
    extras: spell(extraOffsets(chord.quality)),
    writtenKey: writtenKeyName(writtenKey),
    transposed: mod(semitones, 12) !== 0,
    known,
    ...(tuning ? { tuning } : {}),
  };
}
