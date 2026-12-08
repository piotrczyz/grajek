/** Polish texts of the "Sprawdź melodię" option shown to the player. No score in percent, no "Wynik". */
import { MIC_MESSAGES } from '../played-minutes/index.ts';
import type { NoteKind } from '../spike-nuty/results.ts';

export const TITLE = 'Sprawdź melodię';
export const CHOOSE_INSTRUMENT = 'Na czym grasz?';
export const INSTRUMENT_NOTE = 'Pokażemy nuty zapisane dla Twojego instrumentu.';
export const MELODY_LABEL = 'Melodia';
export const START_BUTTON = 'Start';
export const STOP_BUTTON = 'Stop';
export const STARTING = 'Włączam mikrofon…';
export const GET_READY = 'Przygotuj się…';
export const COUNT_IN = 'Odliczanie';
export const PLAY_NOW = 'Graj!';
export const barLabel = (bar: number) => `Takt ${bar}`;
export const STAFF_HEADING = 'Nuty';
export const RESULT_HEADING = 'Jak poszło';
export const DIFFERING_HEADING = 'Nuty, które wyszły inaczej';
export const ALL_MATCH = 'Wszystkie nuty zgodne z nutami. Brawo!';
export const PLAY_AGAIN_BUTTON = 'Zagraj jeszcze raz';
export const CHANGE_MELODY_BUTTON = 'Zmień melodię';
export const BACK = 'Wróć';
export const RETRY_BUTTON = 'Spróbuj ponownie';
export const MIC_ERRORS = {
  denied: MIC_MESSAGES.denied,
  unavailable: MIC_MESSAGES.unavailable,
  other: MIC_MESSAGES.other,
} as const;

export const NOT_RECOGNIZED = 'Nie udało się rozpoznać Twojej gry, więc nie ocenimy nut.';
export const NOT_RECOGNIZED_TIP = 'Spróbuj jeszcze raz: graj bliżej telefonu i w cichym pomieszczeniu.';

/** Polish plural form: 1 nuta, 2 nuty, 5 nut. */
export function plural(n: number, one: string, few: string, many: string): string {
  if (n === 1) return one;
  const last = n % 10;
  const lastTwo = n % 100;
  return last >= 2 && last <= 4 && (lastTwo < 12 || lastTwo > 14) ? few : many;
}

/** What happened to a note, in words (the keys are the spike's note kinds). */
export const WHAT: Record<NoteKind, string> = {
  good: 'zgodna z nutami',
  late: 'za późno',
  early: 'za wcześnie',
  rhythm: 'zły rytm',
  wrongPitch: 'inna nuta',
  missing: 'nie było jej',
  extra: 'dodatkowa',
};
export const TOO_SHORT = 'za krótko';
export const TOO_LONG = 'za długo';
/** Appended to "inna nuta": which note was heard instead. */
export const heardInstead = (name: string) => `zagrano ${name}`;

export interface SummaryCounts {
  good: number;
  total: number;
  late: number;
  early: number;
  rhythm: number;
  wrongPitch: number;
  missing: number;
  extra: number;
}

/** "Zgodnie z nutami: 8 z 10. 1 za późno, 1 inna nuta." Zero counts are left out. */
export function summaryText(s: SummaryCounts): string {
  const parts: string[] = [];
  if (s.late > 0) parts.push(`${s.late} za późno`);
  if (s.early > 0) parts.push(`${s.early} za wcześnie`);
  if (s.rhythm > 0) parts.push(`${s.rhythm} ${plural(s.rhythm, 'zły rytm', 'złe rytmy', 'złych rytmów')}`);
  if (s.wrongPitch > 0) parts.push(`${s.wrongPitch} ${plural(s.wrongPitch, 'inna nuta', 'inne nuty', 'innych nut')}`);
  if (s.missing > 0) parts.push(`${s.missing} ${plural(s.missing, 'nuta pominięta', 'nuty pominięte', 'nut pominiętych')}`);
  if (s.extra > 0) parts.push(`${s.extra} ${plural(s.extra, 'nuta dodatkowa', 'nuty dodatkowe', 'nut dodatkowych')}`);
  const head = `Zgodnie z nutami: ${s.good} z ${s.total}.`;
  return parts.length === 0 ? head : `${head} ${parts.join(', ')}.`;
}

/** The colours of the staff, named in words (nothing is carried by colour alone). */
export const LEGEND: Array<[grade: 'green' | 'yellow' | 'red' | 'extra', text: string]> = [
  ['green', 'zielona: zgodna z nutami'],
  ['yellow', 'żółta: dobra nuta, ale za wcześnie, za późno lub za krótko/za długo'],
  ['red', 'czerwona: inna nuta albo jej nie było'],
  ['extra', 'szara: nuta dodatkowa'],
];
