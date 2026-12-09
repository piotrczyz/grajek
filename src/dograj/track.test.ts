import { describe, expect, it } from 'vitest';
import { trackTitle } from './track.ts';

describe('trackTitle', () => {
  it('strips the extension and trims', () => {
    expect(trackTitle('  Sto lat dla Oli.mp3 ')).toBe('Sto lat dla Oli');
    expect(trackTitle('podklad.final.m4a')).toBe('podklad.final');
  });

  it('keeps a name without an extension', () => {
    expect(trackTitle('Moja piosenka')).toBe('Moja piosenka');
  });

  it('caps the length at 60 characters', () => {
    expect(trackTitle(`${'a'.repeat(100)}.wav`)).toHaveLength(60);
  });

  it('falls back when nothing is left', () => {
    expect(trackTitle(undefined)).toBe('Nagranie');
    expect(trackTitle('')).toBe('Nagranie');
    expect(trackTitle('   .mp3')).toBe('Nagranie');
  });
});
