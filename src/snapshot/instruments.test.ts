import { describe, expect, it } from 'vitest';
import { describesNotes } from './instruments.ts';

describe('describesNotes', () => {
  it('is true for one-note-at-a-time instruments', () => {
    for (const name of ['Skrzypce', 'Flet', 'Wiolonczela', 'Trąbka']) expect(describesNotes(name)).toBe(true);
  });

  it('matches aliases, ignoring case and spaces', () => {
    for (const name of ['klarnet', 'Saksofon', '  ALTÓWKA ', 'puzon', 'obój', 'fagot', 'róg', 'śpiew', 'głos', 'harmonijka']) {
      expect(describesNotes(name)).toBe(true);
    }
  });

  it('matches a word of a longer name', () => {
    expect(describesNotes('flet prosty')).toBe(true);
    expect(describesNotes('Skrzypce elektryczne')).toBe(true);
    expect(describesNotes('saksofon-altowy')).toBe(true);
  });

  it('is false for chord instruments, percussion, "Inny", empty and unknown names', () => {
    for (const name of ['Pianino', 'Gitara', 'Ukulele', 'Perkusja', 'Inny', '', '   ', 'theremin', 'gitara basowa']) {
      expect(describesNotes(name)).toBe(false);
    }
  });
});
