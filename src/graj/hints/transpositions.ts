/**
 * What each instrument reads: written pitch = sounding pitch + `semitones`
 * (a trumpet in B plays a written D to sound a C, so +2). Adding an
 * instrument is one line here. Names are matched ignoring case and diacritics.
 */

interface PitchedEntry {
  semitones: number;
  /** Shown to the player, e.g. "strój B"; only for transposing instruments. */
  tuning?: string;
}

const PITCHED: Record<string, PitchedEntry> = {
  // Presets of the profile screen (src/profile/instruments.ts).
  Pianino: { semitones: 0 },
  Gitara: { semitones: 0 },
  Skrzypce: { semitones: 0 },
  Flet: { semitones: 0 },
  Ukulele: { semitones: 0 },
  Wiolonczela: { semitones: 0 },
  Trąbka: { semitones: 2, tuning: 'strój B' },
  // Common names a profile may carry.
  Klarnet: { semitones: 2, tuning: 'strój B' },
  'Saksofon sopranowy': { semitones: 2, tuning: 'strój B' },
  // Written an octave higher than it sounds; note names do not show octaves.
  'Saksofon tenorowy': { semitones: 2, tuning: 'strój B' },
  'Saksofon altowy': { semitones: 9, tuning: 'strój Es' },
  Róg: { semitones: 7, tuning: 'strój F' },
  'Gitara basowa': { semitones: 0 },
  Altówka: { semitones: 0 },
  Kontrabas: { semitones: 0 },
  Akordeon: { semitones: 0 },
  Keyboard: { semitones: 0 },
  Śpiew: { semitones: 0 },
};

/** Instruments with no pitches to suggest. */
const UNPITCHED = ['Perkusja'];

export type Transposition =
  | { kind: 'pitched'; semitones: number; tuning?: string; known: boolean }
  | { kind: 'unpitched' };

function normalize(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/ł/g, 'l')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');
}

const PITCHED_BY_KEY = new Map(Object.entries(PITCHED).map(([name, entry]) => [normalize(name), entry]));
const UNPITCHED_KEYS = new Set(UNPITCHED.map(normalize));

/** Every instrument name the table knows, for tests and docs. */
export const KNOWN_INSTRUMENTS: readonly string[] = [...Object.keys(PITCHED), ...UNPITCHED];

/** An unknown name (including "Inny") reads concert pitch and is flagged `known: false`. */
export function findTransposition(name: string): Transposition {
  const key = normalize(name);
  if (UNPITCHED_KEYS.has(key)) return { kind: 'unpitched' };
  const entry = PITCHED_BY_KEY.get(key);
  if (!entry) return { kind: 'pitched', semitones: 0, known: false };
  return { kind: 'pitched', semitones: entry.semitones, tuning: entry.tuning, known: true };
}
