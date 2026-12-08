/**
 * Polish note names for a pitch class inside a written major key. Notes of the
 * key's scale get their letter-correct spelling (each letter once, from the
 * tonic's letter); other notes use the key's flat or sharp set.
 */

const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'H'] as const;
const LETTER_PITCH = [0, 2, 4, 5, 7, 9, 11];
const MAJOR_SCALE = [0, 2, 4, 5, 7, 9, 11];

const mod = (n: number, m: number) => ((n % m) + m) % m;

/** Tonic spelling per pitch class (same choice as the chord names in `theory.ts`, at most six accidentals). */
const TONIC_NAMES = ['C', 'Des', 'D', 'Es', 'E', 'F', 'Fis', 'G', 'As', 'A', 'B', 'H'];
/** Tonic letter index into `LETTERS` per pitch class. */
const TONIC_LETTER = [0, 1, 1, 2, 2, 3, 3, 4, 5, 5, 6, 6];
/** Keys written with flats; the rest (and `Fis`) use sharps. */
const FLAT_KEYS = new Set([0, 1, 3, 5, 8, 10]);

const SHARP_NAMES = ['C', 'Cis', 'D', 'Dis', 'E', 'F', 'Fis', 'G', 'Gis', 'A', 'Ais', 'H'];
const FLAT_NAMES = ['C', 'Des', 'D', 'Es', 'E', 'F', 'Ges', 'G', 'As', 'A', 'B', 'H'];

/** "D-dur": same names as `keyName` in `theory.ts`. */
export function writtenKeyName(pitchClass: number): string {
  return `${TONIC_NAMES[mod(Math.round(pitchClass), 12)]}-dur`;
}

/** Letter name plus accidental for a letter index and the pitch class it must show. */
function nameOnLetter(letterIndex: number, pitchClass: number): string {
  const letter = LETTERS[letterIndex];
  const diff = mod(pitchClass - LETTER_PITCH[letterIndex] + 6, 12) - 6;
  if (diff === 0) return letter;
  if (diff === 1) return `${letter}is`;
  // Flats in Polish: Ces Des Es Fes Ges As B (H flat).
  if (diff === -1) {
    if (letter === 'H') return 'B';
    if (letter === 'E' || letter === 'A') return `${letter}s`;
    return `${letter}es`;
  }
  return SHARP_NAMES[mod(pitchClass, 12)];
}

/** Name of `pitchClass` (0-11, C = 0) in the written major key whose tonic is `writtenKeyPitchClass`. */
export function spellNote(pitchClass: number, writtenKeyPitchClass: number): string {
  const key = mod(Math.round(writtenKeyPitchClass), 12);
  const pc = mod(Math.round(pitchClass), 12);
  const degreeIndex = MAJOR_SCALE.findIndex((offset) => mod(key + offset, 12) === pc);
  if (degreeIndex >= 0) return nameOnLetter(mod(TONIC_LETTER[key] + degreeIndex, 7), pc);
  return (FLAT_KEYS.has(key) ? FLAT_NAMES : SHARP_NAMES)[pc];
}
