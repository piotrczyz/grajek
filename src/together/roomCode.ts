/**
 * The room code: the room settings packed into 4 characters, so players can
 * say it aloud or type it. Three payload characters (15 bits) and one check
 * character. Pure: no clock, no network.
 *
 * Piece and style are the index in `PIECES` / `STYLES`: appending to those
 * lists is safe, reordering changes what an old code means (codes live for one
 * lesson). Decoding validates every field and clamps nothing: a bad code is an
 * error, never a silently different room.
 */
import { PIECES, STYLES } from '../graj/repertoire/index.ts';
import { BPM_STEP, MAX_BPM, MAX_KEY, MIN_BPM, MIN_KEY } from '../graj/music/theory.ts';

export interface RoomSettings {
  pieceId: string;
  styleId: string;
  bpm: number;
  key: number;
}

/** Crockford base32: no I, L, O, U. */
const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const LOOK_ALIKES: Record<string, string> = { I: '1', L: '1', O: '0' };

export const CODE_LENGTH = 4;
/** Piece and style indexes take 3 bits each. */
export const MAX_LIST_ENTRIES = 8;
const TEMPO_STEPS = (MAX_BPM - MIN_BPM) / BPM_STEP;

function checkChar(payload: number): number {
  // Three base32 digits; a weighted sum mod 32 catches any single changed character
  // (weights are odd, so coprime with 32) and most swaps of neighbours.
  const a = (payload >> 10) & 31;
  const b = (payload >> 5) & 31;
  const c = payload & 31;
  return (a * 1 + b * 3 + c * 7 + 5) % 32;
}

/** The 4-character code of the settings; throws a `RangeError` when a field is not in the lists / ranges. */
export function encodeRoom(settings: RoomSettings): string {
  const piece = PIECES.findIndex((p) => p.id === settings.pieceId);
  const style = STYLES.findIndex((s) => s.id === settings.styleId);
  const tempo = (settings.bpm - MIN_BPM) / BPM_STEP;
  if (
    piece < 0 ||
    piece >= MAX_LIST_ENTRIES ||
    style < 0 ||
    style >= MAX_LIST_ENTRIES ||
    !Number.isInteger(tempo) ||
    tempo < 0 ||
    tempo > TEMPO_STEPS ||
    !Number.isInteger(settings.key) ||
    settings.key < MIN_KEY ||
    settings.key > MAX_KEY
  ) {
    throw new RangeError('Room settings are outside what a room code can carry');
  }
  const payload = (piece << 12) | (style << 9) | (settings.key << 5) | tempo;
  const chars = [(payload >> 10) & 31, (payload >> 5) & 31, payload & 31, checkChar(payload)];
  return chars.map((n) => ALPHABET[n]).join('');
}

/** Trims, upper-cases and maps look-alike characters; rejects anything that is not a valid room. */
export function decodeRoom(input: string): RoomSettings | null {
  const text = input.trim().toUpperCase();
  if (text.length !== CODE_LENGTH) return null;
  const digits: number[] = [];
  for (const raw of text) {
    const index = ALPHABET.indexOf(LOOK_ALIKES[raw] ?? raw);
    if (index < 0) return null;
    digits.push(index);
  }
  const payload = (digits[0] << 10) | (digits[1] << 5) | digits[2];
  if (checkChar(payload) !== digits[3]) return null;
  const piece = PIECES[(payload >> 12) & 7];
  const style = STYLES[(payload >> 9) & 7];
  const key = (payload >> 5) & 15;
  const tempo = payload & 31;
  if (!piece || !style || key > MAX_KEY || tempo > TEMPO_STEPS) return null;
  return { pieceId: piece.id, styleId: style.id, bpm: MIN_BPM + tempo * BPM_STEP, key };
}

const HASH_PREFIX = '#razem';

/** The hash that opens this room: `#razem/<code>`. */
export function roomLink(code: string): string {
  return `${HASH_PREFIX}/${code}`;
}

/** The code part of `#razem/<code>`, or `null` when the hash has none or cannot be decoded. */
export function parseRoomHash(hash: string): string | null {
  if (!hash.startsWith(`${HASH_PREFIX}/`)) return null;
  let code: string;
  try {
    code = decodeURIComponent(hash.slice(HASH_PREFIX.length + 1)).trim();
  } catch {
    // A hand-edited or truncated link (`#razem/%`) is the same as no code.
    return null;
  }
  return code === '' ? null : code;
}
