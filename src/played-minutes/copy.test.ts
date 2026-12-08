import { describe, expect, it } from 'vitest';
import {
  clockLabel,
  liveTimes,
  minutesWord,
  playedLabel,
  savedMessage,
} from './copy.ts';

describe('minutesWord', () => {
  it.each([
    [0, 'minut'],
    [1, 'minuta'],
    [2, 'minuty'],
    [4, 'minuty'],
    [5, 'minut'],
    [11, 'minut'],
    [12, 'minut'],
    [14, 'minut'],
    [21, 'minut'],
    [22, 'minuty'],
    [24, 'minuty'],
    [25, 'minut'],
    [112, 'minut'],
    [122, 'minuty'],
  ])('%i -> %s', (count, word) => {
    expect(minutesWord(count)).toBe(word);
  });
});

describe('playedLabel', () => {
  it('says 0 minut for nothing, poniżej minuty under a minute, whole minutes after', () => {
    expect(playedLabel(0)).toBe('0 minut');
    expect(playedLabel(1)).toBe('poniżej minuty');
    expect(playedLabel(59_999)).toBe('poniżej minuty');
    expect(playedLabel(60_000)).toBe('1 minuta');
    expect(playedLabel(179_999)).toBe('2 minuty');
    expect(playedLabel(5 * 60_000)).toBe('5 minut');
    expect(playedLabel(125 * 60_000)).toBe('125 minut');
  });
});

describe('clockLabel and live texts', () => {
  it('formats m:ss', () => {
    expect(clockLabel(0)).toBe('0:00');
    expect(clockLabel(9_999)).toBe('0:09');
    expect(clockLabel(65_000)).toBe('1:05');
    expect(clockLabel(61 * 60_000)).toBe('61:00');
    expect(liveTimes(42_000, 70_000)).toBe('Zagrane: 0:42 · Czas: 1:10');
  });

  it('builds the saved message', () => {
    expect(savedMessage(190_000)).toBe('Zapisane. Zagrane: 3 minuty.');
  });
});
