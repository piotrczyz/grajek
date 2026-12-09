/**
 * Polish text of the weekly report, rendered from the report facts at display
 * time. Only counts, names and ranges: nothing is graded, nothing is coloured
 * and nothing presses. The quiet week is one neutral sentence.
 */
import { midiNoteName, pitchClassName } from '../graj/music/theory.ts';
import { minutesWord, playedLabel } from '../played-minutes/copy.ts';
import { PROGRAM_NOTE } from '../snapshot/copy.ts';
import type { WeekChange, WeekNotes, WeekReport, WeekSuggestion, WeeklyReport } from './types.ts';

export const TITLE = 'Raport tygodnia';
export const LABEL_PLAYED = 'Zagrane';
export const LABEL_TEMPO = 'Tempo';
export const LABEL_INSTRUMENTS = 'Instrumenty';
export const LABEL_NOTES = 'Dźwięki';
export const LABEL_CHANGE = 'Co się zmieniło';
export const LABEL_SUGGESTION = 'Na następny tydzień';

export const QUIET = 'W zeszłym tygodniu nie było grania. Podkład czeka, kiedy zechcesz.';
export const SIMILAR = 'Podobnie jak tydzień wcześniej';

const MIN_MINUTES_SHOWN_MS = 60_000;
const MAX_NEW_NOTES = 3;
const MOST_USED_SHOWN = 3;

const MONTHS_GENITIVE = [
  'stycznia',
  'lutego',
  'marca',
  'kwietnia',
  'maja',
  'czerwca',
  'lipca',
  'sierpnia',
  'września',
  'października',
  'listopada',
  'grudnia',
];

/** "1–7 grudnia" within a month, "29 grudnia – 4 stycznia" across months, for the week starting `weekStart`. */
export function weekDatesLabel(weekStart: string): string {
  const [year, month, day] = weekStart.split('-').map(Number);
  const start = new Date(year, month - 1, day);
  const end = new Date(year, month - 1, day + 6);
  const startMonth = MONTHS_GENITIVE[start.getMonth()];
  const endMonth = MONTHS_GENITIVE[end.getMonth()];
  if (start.getMonth() === end.getMonth()) return `${start.getDate()}–${end.getDate()} ${endMonth}`;
  return `${start.getDate()} ${startMonth} – ${end.getDate()} ${endMonth}`;
}

/** "w 1 dniu", "w 2 dniach". */
export function daysText(count: number): string {
  return count === 1 ? 'w 1 dniu' : `w ${count} dniach`;
}

export interface WeeklyReportRows {
  title: string;
  dates: string;
  programNote: string;
  /** The neutral sentence of a quiet week; null for a week report. */
  quiet: string | null;
  rows: { label: string; value: string }[];
  suggestion: { label: string; text: string } | null;
}

function notesText(notes: WeekNotes): string | null {
  if (notes.status === 'none') return null;
  if (notes.status === 'uncertain') {
    return 'Nie rozpoznałem dźwięków wystarczająco pewnie, więc ich nie opisuję.';
  }
  const names = notes.pitchClasses.slice(0, MOST_USED_SHOWN).map((entry) => pitchClassName(entry.pc));
  const most = names.length > 0 ? `najczęściej ${names.join(', ')}; ` : '';
  return `${most}zakres od ${midiNoteName(notes.lowMidi)} do ${midiNoteName(notes.highMidi)}`;
}

function changeText(change: WeekChange): string {
  const parts: string[] = [];
  const minutes = Math.round(Math.abs(change.playedMsDelta) / 60_000);
  if (Math.abs(change.playedMsDelta) >= MIN_MINUTES_SHOWN_MS && minutes >= 1) {
    parts.push(`${change.playedMsDelta > 0 ? 'więcej' : 'mniej'} grania o ${minutes} ${minutesWord(minutes)}`);
  }
  if (change.tempoDeltaBpm !== 0) {
    parts.push(`tempo ${change.tempoDeltaBpm > 0 ? 'szybsze' : 'wolniejsze'} o ${Math.abs(change.tempoDeltaBpm)} BPM`);
  }
  if (change.newPitchClasses.length > 0) {
    const names = change.newPitchClasses.slice(0, MAX_NEW_NOTES).map(pitchClassName);
    parts.push(`${names.length === 1 ? 'nowy dźwięk' : 'nowe dźwięki'}: ${names.join(', ')}`);
  }
  if (parts.length === 0) return SIMILAR;
  const text = parts.join('; ');
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function suggestionText(suggestion: WeekSuggestion): string {
  switch (suggestion.id) {
    case 'closer-to-phone':
      return 'Ustaw telefon bliżej instrumentu i zadbaj o ciszę w pokoju. Wtedy łatwiej rozpoznam dźwięki.';
    case 'other-tempo':
      return `Spróbuj zagrać z podkładem w tempie ${suggestion.bpm ?? 90} BPM.`;
    case 'other-style':
      return 'Spróbuj zagrać z podkładem w innym stylu.';
    case 'try-graj':
      return 'Spróbuj zagrać z podkładem. Wtedy opiszę też tempo i dźwięki.';
  }
}

function weekRows(report: WeekReport): { label: string; value: string }[] {
  const rows = [{ label: LABEL_PLAYED, value: `${playedLabel(report.playedMs)} ${daysText(report.daysPlayed)}` }];
  if (report.tempo) {
    const { mainBpm, minBpm, maxBpm } = report.tempo;
    rows.push({
      label: LABEL_TEMPO,
      value: minBpm === maxBpm ? `${mainBpm} BPM` : `${mainBpm} BPM (od ${minBpm} do ${maxBpm})`,
    });
  }
  if (report.instruments.length > 0) {
    rows.push({ label: LABEL_INSTRUMENTS, value: report.instruments.join(', ') });
  }
  const notes = notesText(report.notes);
  if (notes !== null) rows.push({ label: LABEL_NOTES, value: notes });
  if (report.change) rows.push({ label: LABEL_CHANGE, value: changeText(report.change) });
  return rows;
}

/** Rows for the card, from a report. */
export function weeklyReportRows(report: WeeklyReport): WeeklyReportRows {
  const base = { title: TITLE, dates: weekDatesLabel(report.weekStart), programNote: PROGRAM_NOTE };
  if (report.kind === 'quiet') return { ...base, quiet: QUIET, rows: [], suggestion: null };
  return {
    ...base,
    quiet: null,
    rows: weekRows(report),
    suggestion: { label: LABEL_SUGGESTION, text: suggestionText(report.suggestion) },
  };
}

/** Texts of the atlas look of the report page. */
export const REPORT_LOADING = 'Wczytuję raport…';
export const REPORT_FAILED = 'Nie udało się wczytać raportu tygodnia.';
export const REPORT_EMPTY = 'Brak zapisanych minut do podsumowania.';
export const REPORT_HOME = 'Strona główna';
export const REPORT_STRIP_LABEL = 'Dni w raportowanym tygodniu';
