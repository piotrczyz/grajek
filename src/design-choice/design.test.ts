import { describe, expect, it } from 'vitest';
import { DEFAULT_DESIGN, DESIGNS, parseDesign } from './design.ts';

describe('parseDesign', () => {
  it('keeps the known designs', () => {
    expect(parseDesign('poster')).toBe('poster');
    expect(parseDesign('atlas')).toBe('atlas');
  });

  it.each([undefined, null, 42, 'neon', '', {}])('falls back to poster for %j', (value) => {
    expect(parseDesign(value)).toBe('poster');
  });

  it('defaults to poster and lists it first', () => {
    expect(DEFAULT_DESIGN).toBe('poster');
    expect(DESIGNS).toEqual(['poster', 'atlas']);
  });
});
