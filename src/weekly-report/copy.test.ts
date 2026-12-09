import { describe, expect, it } from 'vitest';
import { PROGRAM_NOTE } from '../snapshot/copy.ts';
import { daysText, QUIET, SIMILAR, weekDatesLabel, weeklyReportRows } from './copy.ts';
import type { WeekNotes, WeekReport, WeekSuggestion, WeeklyReport } from './types.ts';

const JUDGING = ['źle', 'błąd', 'błęd', 'fałsz', 'dobrze', 'dobry', 'świetn', 'popraw', 'brawo', 'wspanial', 'kiepsk', 'słab', 'lepiej', 'gorzej', 'niestety', 'wynik', 'punkt'];
const PRESSURE = ['szkoda', 'musisz', 'powinieneś', 'powinnaś', 'zaległ', 'seria', 'ranking'];
const COLOURS = ['kolor', 'czerwon', 'zielon', 'niebiesk', 'żółt', 'pomarańcz', 'fiolet', 'różow', 'szar', 'czarn', 'biał', 'brąz'];

function week(over: Partial<WeekReport> = {}): WeekReport {
  return {
    kind: 'week',
    weekStart: '2026-11-30',
    playedMs: 25 * 60_000,
    daysPlayed: 3,
    sessionCount: 4,
    instruments: ['Gitara'],
    tempo: { mainBpm: 90, minBpm: 80, maxBpm: 100 },
    notes: { status: 'described', pitchClasses: [{ pc: 0, share: 0.5 }, { pc: 4, share: 0.3 }, { pc: 7, share: 0.2 }], lowMidi: 60, highMidi: 76 },
    change: { playedMsDelta: 600_000, daysPlayedDelta: 1, tempoDeltaBpm: 10, newPitchClasses: [9] },
    suggestion: { id: 'other-tempo', bpm: 100 },
    ...over,
  };
}
const labels = (r: WeeklyReport) => weeklyReportRows(r).rows.map((row) => row.label);
const rowValue = (r: WeeklyReport, label: string) => weeklyReportRows(r).rows.find((row) => row.label === label)?.value;

describe('weekDatesLabel', () => {
  it('within a month', () => expect(weekDatesLabel('2026-11-30')).toBe('30 listopada – 6 grudnia'));
  it('within one month', () => expect(weekDatesLabel('2026-12-07')).toBe('7–13 grudnia'));
  it('across months', () => expect(weekDatesLabel('2026-10-26')).toBe('26 października – 1 listopada'));
  it('across a year', () => expect(weekDatesLabel('2026-12-28')).toBe('28 grudnia – 3 stycznia'));
  it('starting on the first', () => expect(weekDatesLabel('2026-06-01')).toBe('1–7 czerwca'));
});

describe('plurals', () => {
  it('days', () => {
    expect(daysText(1)).toBe('w 1 dniu');
    expect(daysText(2)).toBe('w 2 dniach');
    expect(daysText(5)).toBe('w 5 dniach');
    expect(daysText(7)).toBe('w 7 dniach');
  });
  it('minutes in the played row and the change', () => {
    for (const [minutes, word] of [[1, 'minuta'], [2, 'minuty'], [5, 'minut'], [22, 'minuty']] as const) {
      expect(rowValue(week({ playedMs: minutes * 60_000 }), 'Zagrane')).toContain(`${minutes} ${word}`);
      expect(rowValue(week({ change: { playedMsDelta: minutes * 60_000, daysPlayedDelta: 0, tempoDeltaBpm: 0, newPitchClasses: [] } }), 'Co się zmieniło')).toContain(`o ${minutes} ${word}`);
    }
  });
});

describe('weeklyReportRows', () => {
  it('renders a full week', () => {
    const r = weeklyReportRows(week());
    expect(r.title).toBe('Raport tygodnia');
    expect(r.dates).toBe('30 listopada – 6 grudnia');
    expect(r.quiet).toBeNull();
    expect(r.rows).toEqual([
      { label: 'Zagrane', value: '25 minut w 3 dniach' },
      { label: 'Tempo', value: '90 BPM (od 80 do 100)' },
      { label: 'Instrumenty', value: 'Gitara' },
      { label: 'Dźwięki', value: 'najczęściej C, E, G; zakres od C4 do E5' },
      { label: 'Co się zmieniło', value: 'Więcej grania o 10 minut; tempo szybsze o 10 BPM; nowy dźwięk: A' },
    ]);
    expect(r.suggestion).toEqual({ label: 'Na następny tydzień', text: 'Spróbuj zagrać z podkładem w tempie 100 BPM.' });
  });

  it('shows one tempo without a range when it did not move', () => {
    expect(rowValue(week({ tempo: { mainBpm: 90, minBpm: 90, maxBpm: 90 } }), 'Tempo')).toBe('90 BPM');
  });

  it('omits Tempo, Instrumenty, Dźwięki and Co się zmieniło when there is nothing to say', () => {
    const r = week({ tempo: null, instruments: [], notes: { status: 'none' }, change: null, suggestion: { id: 'try-graj' } });
    expect(labels(r)).toEqual(['Zagrane']);
  });

  it('describes uncertain notes as the limit of the program', () => {
    expect(rowValue(week({ notes: { status: 'uncertain' } }), 'Dźwięki')).toContain('Nie rozpoznałem');
  });

  it('says the weeks are similar when nothing qualifies', () => {
    const change = { playedMsDelta: 30_000, daysPlayedDelta: 0, tempoDeltaBpm: 0, newPitchClasses: [] };
    expect(rowValue(week({ change }), 'Co się zmieniło')).toBe(SIMILAR);
  });

  it('limits new notes to three and says less when the tempo slowed', () => {
    const change = { playedMsDelta: -120_000, daysPlayedDelta: -1, tempoDeltaBpm: -5, newPitchClasses: [0, 2, 4, 5] };
    expect(rowValue(week({ change }), 'Co się zmieniło')).toBe('Mniej grania o 2 minuty; tempo wolniejsze o 5 BPM; nowe dźwięki: C, D, E');
  });

  it('renders a quiet report as one sentence with no rows and no suggestion', () => {
    const r = weeklyReportRows({ kind: 'quiet', weekStart: '2026-11-30' });
    expect(r.quiet).toBe(QUIET);
    expect(r.rows).toEqual([]);
    expect(r.suggestion).toBeNull();
    expect(r.programNote).toBe(PROGRAM_NOTE);
  });

  it('never judges, presses or colours, and always carries the program marker', () => {
    const suggestions: WeekSuggestion[] = [{ id: 'closer-to-phone' }, { id: 'other-tempo', bpm: 100 }, { id: 'other-style' }, { id: 'try-graj' }];
    const notes: WeekNotes[] = [
      { status: 'none' },
      { status: 'uncertain' },
      { status: 'described', pitchClasses: [{ pc: 2, share: 1 }], lowMidi: 50, highMidi: 80 },
    ];
    const reports: WeeklyReport[] = [{ kind: 'quiet', weekStart: '2026-12-28' }];
    for (const suggestion of suggestions) {
      for (const n of notes) {
        for (const change of [null, { playedMsDelta: 0, daysPlayedDelta: 0, tempoDeltaBpm: 0, newPitchClasses: [] }, { playedMsDelta: -900_000, daysPlayedDelta: -2, tempoDeltaBpm: -10, newPitchClasses: [1, 3] }]) {
          for (const tempo of [null, { mainBpm: 70, minBpm: 70, maxBpm: 70 }]) {
            reports.push(week({ suggestion, notes: n, change, tempo, instruments: tempo ? ['Flet', 'Skrzypce'] : [] }));
          }
        }
      }
    }
    for (const report of reports) {
      const r = weeklyReportRows(report);
      expect(r.programNote).toBe(PROGRAM_NOTE);
      const text = [r.title, r.dates, r.quiet ?? '', ...r.rows.flatMap((row) => [row.label, row.value]), r.suggestion?.text ?? ''].join(' ').toLowerCase();
      for (const word of [...JUDGING, ...PRESSURE, ...COLOURS]) expect(text, `${word} in ${text}`).not.toContain(word);
    }
  });
});
