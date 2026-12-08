import { describe, expect, it } from 'vitest';
import { GAME_LISTEN, GAME_NO_WRONG, GAME_START, GAME_STOP, GAME_YOUR_TURN } from './copy.ts';

describe('answer game copy', () => {
  it('never judges the answer', () => {
    const judging = /dobrze|źle|brawo|błąd|błęd|punkt|wynik|poprawn/i;
    for (const text of [GAME_START, GAME_STOP, GAME_LISTEN, GAME_YOUR_TURN, GAME_NO_WRONG]) {
      expect(text).not.toMatch(judging);
    }
  });
});
