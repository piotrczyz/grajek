// Which instruments get a notes section in the snapshot: the one-note-at-a-time
// ones. Chord instruments (piano, guitar, ukulele), percussion, "Inny" and
// unknown names get minutes and tempo only. One table so T2 can reorder or
// shrink it.

const NOTE_INSTRUMENT_WORDS: ReadonlySet<string> = new Set([
  'skrzypce',
  'flet',
  'wiolonczela',
  'trąbka',
  'klarnet',
  'saksofon',
  'altówka',
  'puzon',
  'obój',
  'fagot',
  'róg',
  'śpiew',
  'głos',
  'harmonijka',
]);

/** True when the instrument plays one note at a time, matched on the trimmed name or one of its words. */
export function describesNotes(instrumentName: string): boolean {
  const name = instrumentName.trim().toLowerCase();
  if (name === '') return false;
  if (NOTE_INSTRUMENT_WORDS.has(name)) return true;
  return name.split(/[^\p{L}]+/u).some((word) => NOTE_INSTRUMENT_WORDS.has(word));
}
