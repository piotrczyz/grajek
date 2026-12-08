import { describe, expect, it } from 'vitest';
import { PROGRAM_NOTE, scaleText, semitonesWord, snapshotRows, TITLE } from './copy.ts';
import { described, snapshot, TEMPO } from './fixtures.ts';
import type { Change, NotesPart, Snapshot, Suggestion } from './types.ts';

const JUDGING = ['źle', 'błąd', 'błęd', 'fałsz', 'dobrze', 'dobry', 'świetn', 'popraw', 'brawo', 'wspanial', 'kiepsk', 'słab', 'lepiej', 'gorzej', 'niestety', 'wynik', 'punkt'];
const COLOURS = ['kolor', 'czerwon', 'zielon', 'niebiesk', 'żółt', 'pomarańcz', 'fiolet', 'różow', 'szar', 'czarn', 'biał', 'brąz'];

function everyText(s: Snapshot, playedMs: number): string {
  const r = snapshotRows(s, playedMs);
  return [r.title, r.programNote, ...r.rows.flatMap((row) => [row.label, row.value]), r.suggestion.label, r.suggestion.text]
    .join('\n')
    .toLowerCase();
}

const notesGrid: NotesPart[] = [
  { status: 'minutes-only' },
  { status: 'uncertain', reason: 'too-few-notes' },
  { status: 'uncertain', reason: 'unclear-signal' },
  described(),
  described({ scale: { tonic: 0, fit: 0.97 } }),
  described({ scale: { tonic: 1, fit: 0.9 }, pitchClasses: [{ pc: 1, share: 1 }] }),
  described({ pitchClasses: [], lowMidi: 0, highMidi: 127 }),
];
const changeGrid: (Change | null)[] = [
  null,
  { sinceStartedAt: 'x', playedMsDelta: 0, tempoDeltaBpm: 0, newPitchClasses: [], rangeDeltaSemitones: null },
  { sinceStartedAt: 'x', playedMsDelta: 61_000, tempoDeltaBpm: 10, newPitchClasses: [1, 3, 6, 8], rangeDeltaSemitones: 12 },
  { sinceStartedAt: 'x', playedMsDelta: -600_000, tempoDeltaBpm: -5, newPitchClasses: [5], rangeDeltaSemitones: -3 },
  { sinceStartedAt: 'x', playedMsDelta: 59_000, tempoDeltaBpm: 0, newPitchClasses: [], rangeDeltaSemitones: 2 },
];
const suggestionGrid: Suggestion[] = [
  { id: 'closer-to-phone' },
  { id: 'play-longer' },
  { id: 'add-scale-note', pc: 5 },
  { id: 'add-scale-note' },
  { id: 'other-tempo', bpm: 100 },
  { id: 'other-tempo' },
  { id: 'other-style' },
];
const tempoGrid = [TEMPO, { mainBpm: 100, minBpm: 80, maxBpm: 120 }];
const playedGrid = [0, 30_000, 60_000, 125_000, 7_200_000];

describe('snapshotRows', () => {
  it('always carries the program marker and no judging or colour words', () => {
    let checked = 0;
    for (const notes of notesGrid)
      for (const change of changeGrid)
        for (const suggestion of suggestionGrid)
          for (const tempo of tempoGrid)
            for (const played of playedGrid) {
              const s = snapshot({ notes, change, suggestion, tempo });
              const text = everyText(s, played);
              expect(text).toContain(PROGRAM_NOTE.toLowerCase());
              expect(snapshotRows(s, played).title).toBe(TITLE);
              for (const word of [...JUDGING, ...COLOURS]) expect(text, `${word} in ${text}`).not.toContain(word);
              checked += 1;
            }
    expect(checked).toBe(notesGrid.length * changeGrid.length * suggestionGrid.length * tempoGrid.length * playedGrid.length);
  });

  it('shows minutes, tempo, notes and the scale only when named', () => {
    const rows = snapshotRows(
      snapshot({ tempo: { mainBpm: 100, minBpm: 80, maxBpm: 120 }, notes: described({ scale: { tonic: 0, fit: 0.95 } }) }),
      4 * 60_000,
    ).rows;
    expect(rows.map((r) => r.label)).toEqual(['Zagrane', 'Tempo', 'Dźwięki', 'Skala', 'Co się zmieniło']);
    expect(rows[0].value).toBe('4 minuty');
    expect(rows[1].value).toBe('100 BPM (od 80 do 120)');
    expect(rows[2].value).toBe('najczęściej C, E, G; zakres od C4 do E5');
    expect(rows[3].value).toBe('C-dur (a-moll)');
    const noScale = snapshotRows(snapshot({ notes: described() }), 60_000).rows.map((r) => r.label);
    expect(noScale).not.toContain('Skala');
  });

  it('says in the program\'s words when notes are uncertain or not described', () => {
    const uncertain = snapshotRows(snapshot({ notes: { status: 'uncertain', reason: 'unclear-signal' } }), 60_000);
    expect(uncertain.rows[2].value).toContain('Nie rozpoznałem dźwięków wystarczająco pewnie');
    const minutesOnly = snapshotRows(snapshot(), 60_000);
    expect(minutesOnly.rows[2].value).toBe('Dla tego instrumentu opisuję tylko minuty i tempo.');
  });

  it('writes the change row from the facts that qualify', () => {
    const value = (change: Change | null) => snapshotRows(snapshot({ change }), 0).rows.at(-1)?.value;
    expect(value(null)).toBe('To pierwsza migawka');
    expect(value(changeGrid[1])).toBe('Podobnie jak ostatnio');
    expect(value(changeGrid[4])).toBe('Podobnie jak ostatnio');
    expect(value(changeGrid[2])).toBe('Więcej grania o 1 minuta; tempo szybsze o 10 BPM; nowe dźwięki: Des, Es, Fis; zakres szerszy o 12 półtonów');
    expect(value(changeGrid[3])).toBe('Mniej grania o 10 minut; tempo wolniejsze o 5 BPM; nowy dźwięk: F; zakres węższy o 3 półtony');
  });

  it('words each suggestion as an invitation', () => {
    const text = (suggestion: Suggestion, s: Partial<Snapshot> = {}) =>
      snapshotRows(snapshot({ suggestion, ...s }), 0).suggestion.text;
    expect(snapshotRows(snapshot(), 0).suggestion.label).toBe('Na następny raz');
    expect(text({ id: 'closer-to-phone' })).toContain('bliżej');
    expect(text({ id: 'add-scale-note', pc: 5 }, { notes: described({ scale: { tonic: 0, fit: 1 } }) })).toContain('F ze skali C-dur');
    expect(text({ id: 'other-tempo', bpm: 100 })).toContain('100 BPM');
  });
});

describe('helpers', () => {
  it('pluralises półton', () => {
    expect([1, 2, 4, 5, 12, 22].map(semitonesWord)).toEqual(['półton', 'półtony', 'półtony', 'półtonów', 'półtonów', 'półtony']);
  });

  it('names the relative minor in lowercase', () => {
    expect(scaleText(0)).toBe('C-dur (a-moll)');
    expect(scaleText(3)).toBe('Es-dur (c-moll)');
    expect(scaleText(10)).toBe('B-dur (g-moll)');
    expect(scaleText(4)).toBe('E-dur (cis-moll)');
    expect(scaleText(11)).toBe('H-dur (gis-moll)');
    expect(scaleText(6)).toBe('Fis-dur (dis-moll)');
  });
});
