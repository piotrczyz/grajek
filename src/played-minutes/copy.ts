/** Polish texts of the "Zagrane minuty" card shown to the player. */
import type { MicErrorKind } from '../spike-nuty/audio/mic.ts';

export const TITLE = 'Zagrane minuty';
export const THIS_WEEK = 'Ten tydzień';
export const LAST_WEEK = 'Poprzedni tydzień';
export const START = 'Zacznij grać';
export const STARTING = 'Włączam mikrofon…';
export const STOP = 'Skończ';
export const HEARD = 'Słyszę, że grasz';
export const WAITING = 'Czekam na granie';
export const NO_PLAYING = 'Nie usłyszałem grania, więc nic nie zapisałem.';
export const SAVE_FAILED = 'Nie udało się zapisać tej sesji.';
export const SAVE_AGAIN = 'Zapisz jeszcze raz';
export const LESS_THAN_MINUTE = 'poniżej minuty';

export const MIC_MESSAGES: Record<MicErrorKind, string> = {
  denied:
    'Nie mam dostępu do mikrofonu. Zezwól na mikrofon w ustawieniach przeglądarki i spróbuj jeszcze raz.',
  unavailable: 'Nie znalazłem mikrofonu w tym urządzeniu.',
  other: 'Nie udało się włączyć mikrofonu. Spróbuj jeszcze raz.',
};

/** Polish plural of "minuta": 1 minuta, 2-4 minuty, 5-21 minut, 22-24 minuty. */
export function minutesWord(count: number): string {
  if (count === 1) return 'minuta';
  const lastTwo = count % 100;
  const last = count % 10;
  if (last >= 2 && last <= 4 && !(lastTwo >= 12 && lastTwo <= 14)) return 'minuty';
  return 'minut';
}

/** Whole minutes, "poniżej minuty" for a non-zero time under a minute, "0 minut" for none. */
export function playedLabel(ms: number): string {
  if (ms <= 0) return `0 ${minutesWord(0)}`;
  const minutes = Math.floor(ms / 60_000);
  if (minutes === 0) return LESS_THAN_MINUTE;
  return `${minutes} ${minutesWord(minutes)}`;
}

/** Live clock `m:ss` (minutes grow past 59, no hours). */
export function clockLabel(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const seconds = String(total % 60).padStart(2, '0');
  return `${Math.floor(total / 60)}:${seconds}`;
}

export const savedMessage = (playedMs: number) => `Zapisane. Zagrane: ${playedLabel(playedMs)}.`;
export const liveTimes = (playedMs: number, elapsedMs: number) =>
  `Zagrane: ${clockLabel(playedMs)} · Czas: ${clockLabel(elapsedMs)}`;
