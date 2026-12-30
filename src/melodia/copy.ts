/** Polish texts of the "Sprawdź melodię" option shown to the player. No score in percent, no "Wynik". */
import { MIC_MESSAGES } from '../played-minutes/index.ts';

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
export const ALL_MATCH = 'Wszystkie dźwięki trafione. Brawo!';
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

/** What happened to a note that was not hit, in words. */
export const WHAT = {
  wrongPitch: 'inna nuta',
  missing: 'nie było jej',
  extra: 'dodatkowa',
} as const;
/** Appended to "inna nuta": which note was heard instead. */
export const heardInstead = (name: string) => `zagrano ${name}`;

export interface MissCounts {
  total: number;
  wrongPitch: number;
  missing: number;
  extra: number;
}

/** "Trafione dźwięki: 8 z 10. 1 inna nuta, 1 nuta pominięta." Zero counts are left out. */
export function summaryText(hits: number, s: MissCounts): string {
  const parts: string[] = [];
  if (s.wrongPitch > 0) parts.push(`${s.wrongPitch} ${plural(s.wrongPitch, 'inna nuta', 'inne nuty', 'innych nut')}`);
  if (s.missing > 0) parts.push(`${s.missing} ${plural(s.missing, 'nuta pominięta', 'nuty pominięte', 'nut pominiętych')}`);
  if (s.extra > 0) parts.push(`${s.extra} ${plural(s.extra, 'nuta dodatkowa', 'nuty dodatkowe', 'nut dodatkowych')}`);
  const head = `Trafione dźwięki: ${hits} z ${s.total}.`;
  return parts.length === 0 ? head : `${head} ${parts.join(', ')}.`;
}

/** One hint for the whole playing, or null when every hit note came close to the beat. */
export function rhythmHint(late: number, early: number): string | null {
  const parts: string[] = [];
  if (late > 0) parts.push(`${late} ${plural(late, 'nuta', 'nuty', 'nut')} za późno`);
  if (early > 0) parts.push(`${early} ${plural(early, 'nuta', 'nuty', 'nut')} za wcześnie`);
  return parts.length === 0 ? null : `Wskazówka do rytmu: ${parts.join(', ')}. Posłuchaj metronomu i spróbuj jeszcze raz.`;
}

/** The colours of the staff, named in words (nothing is carried by colour alone). */
export const LEGEND: Array<[grade: 'green' | 'yellow' | 'red' | 'extra', text: string]> = [
  ['green', 'zielona: trafiony dźwięk'],
  ['yellow', 'żółta: trafiony dźwięk, ale sporo za wcześnie lub za późno'],
  ['red', 'czerwona: inna nuta albo jej nie było'],
  ['extra', 'szara: nuta dodatkowa'],
];
