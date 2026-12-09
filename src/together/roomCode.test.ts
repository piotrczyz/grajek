import { describe, expect, it } from 'vitest';
import { PIECES, STYLES } from '../graj/repertoire/index.ts';
import { BPM_STEP, MAX_BPM, MIN_BPM } from '../graj/music/theory.ts';
import { decodeRoom, encodeRoom, MAX_LIST_ENTRIES, parseRoomHash, roomLink, type RoomSettings } from './roomCode.ts';

const tempos = Array.from({ length: (MAX_BPM - MIN_BPM) / BPM_STEP + 1 }, (_, i) => MIN_BPM + i * BPM_STEP);

describe('room code', () => {
  it('has 17 tempos', () => {
    expect(tempos).toHaveLength(17);
  });

  it('round-trips every piece, style, key and tempo', () => {
    let count = 0;
    for (const piece of PIECES) {
      for (const style of STYLES) {
        for (let key = 0; key <= 11; key += 1) {
          for (const bpm of tempos) {
            const room: RoomSettings = { pieceId: piece.id, styleId: style.id, bpm, key };
            const code = encodeRoom(room);
            expect(code).toMatch(/^[0-9A-HJKMNP-TV-Z]{4}$/);
            expect(decodeRoom(code)).toEqual(room);
            count += 1;
          }
        }
      }
    }
    expect(count).toBe(PIECES.length * STYLES.length * 12 * 17);
  });

  it('accepts lower case, spaces and look-alike characters', () => {
    const room: RoomSettings = { pieceId: PIECES[0].id, styleId: STYLES[1].id, bpm: 95, key: 7 };
    const code = encodeRoom(room);
    expect(decodeRoom(code.toLowerCase())).toEqual(room);
    expect(decodeRoom(`  ${code} `)).toEqual(room);
    // Find a code containing 0 or 1 so look-alikes can be substituted.
    let tested = 0;
    for (const bpm of tempos) {
      for (let key = 0; key <= 11; key += 1) {
        const r: RoomSettings = { pieceId: PIECES[0].id, styleId: STYLES[0].id, bpm, key };
        const c = encodeRoom(r);
        if (!/[01]/.test(c)) continue;
        expect(decodeRoom(c.replace(/0/g, 'O').replace(/1/g, 'I'))).toEqual(r);
        expect(decodeRoom(c.replace(/1/g, 'l'))).toEqual(r);
        tested += 1;
      }
    }
    expect(tested).toBeGreaterThan(0);
  });

  it('rejects a code with any one character changed (check character)', () => {
    const alphabet = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
    const room: RoomSettings = { pieceId: PIECES[0].id, styleId: STYLES[2].id, bpm: 80, key: 3 };
    const code = encodeRoom(room);
    for (let pos = 0; pos < 4; pos += 1) {
      for (const ch of alphabet) {
        if (ch === code[pos]) continue;
        const typo = code.slice(0, pos) + ch + code.slice(pos + 1);
        expect(decodeRoom(typo)).toBeNull();
      }
    }
  });

  it('rejects wrong length, foreign characters and unknown indexes', () => {
    expect(decodeRoom('')).toBeNull();
    expect(decodeRoom('ABC')).toBeNull();
    expect(decodeRoom('ABCDE')).toBeNull();
    expect(decodeRoom('AB-D')).toBeNull();
    expect(decodeRoom('UUUU')).toBeNull();
    // Every 4-character string that passes the check character but names an unknown index is rejected.
    const alphabet = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
    let valid = 0;
    for (const a of alphabet) {
      for (const b of alphabet) {
        for (const c of alphabet) {
          for (const d of alphabet) {
            const room = decodeRoom(a + b + c + d);
            if (!room) continue;
            valid += 1;
            expect(PIECES.some((p) => p.id === room.pieceId)).toBe(true);
            expect(STYLES.some((s) => s.id === room.styleId)).toBe(true);
            expect(room.key).toBeLessThanOrEqual(11);
            expect(room.bpm).toBeGreaterThanOrEqual(MIN_BPM);
            expect(room.bpm).toBeLessThanOrEqual(MAX_BPM);
          }
        }
      }
    }
    expect(valid).toBe(PIECES.length * STYLES.length * 12 * 17);
  });

  it('refuses to encode settings the code cannot carry', () => {
    const ok: RoomSettings = { pieceId: PIECES[0].id, styleId: STYLES[0].id, bpm: 100, key: 0 };
    expect(() => encodeRoom({ ...ok, pieceId: 'nope' })).toThrow(RangeError);
    expect(() => encodeRoom({ ...ok, styleId: 'nope' })).toThrow(RangeError);
    expect(() => encodeRoom({ ...ok, bpm: 102 })).toThrow(RangeError);
    expect(() => encodeRoom({ ...ok, bpm: 145 })).toThrow(RangeError);
    expect(() => encodeRoom({ ...ok, key: 12 })).toThrow(RangeError);
  });

  it('fails when a list outgrows what the code carries (3 bits each)', () => {
    expect(PIECES.length).toBeLessThanOrEqual(MAX_LIST_ENTRIES);
    expect(STYLES.length).toBeLessThanOrEqual(MAX_LIST_ENTRIES);
  });
});

describe('room hash', () => {
  it('builds and parses #razem/<code>', () => {
    expect(roomLink('K7QM')).toBe('#razem/K7QM');
    expect(parseRoomHash('#razem/K7QM')).toBe('K7QM');
    expect(parseRoomHash('#razem')).toBeNull();
    expect(parseRoomHash('#razem/')).toBeNull();
    expect(parseRoomHash('#graj/K7QM')).toBeNull();
    expect(parseRoomHash('')).toBeNull();
  });

  it('treats a malformed percent-escape as no code instead of throwing', () => {
    expect(parseRoomHash('#razem/%')).toBeNull();
    expect(parseRoomHash('#razem/%zz')).toBeNull();
    expect(parseRoomHash('#razem/%E0%A4%A')).toBeNull();
  });
});
