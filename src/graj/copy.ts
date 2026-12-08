/** Polish texts of the Graj screen shown to the player. */
import { MIC_MESSAGES } from '../played-minutes/index.ts';
import type { MicStatus } from './session.ts';

export const TITLE = 'Graj';
export const CHOOSE_INSTRUMENT = 'Na czym grasz?';
export const BACK = 'Wróć';
export const CHECK_MELODY = 'Sprawdź melodię';
export const STOP_LABEL = 'Skończ';
export const AGAIN = 'Graj jeszcze raz';
export const CHORD_LABEL = 'Teraz gra akord';
export const STYLE_LABEL = 'Styl';
export const TEMPO_LABEL = 'Tempo';
export const KEY_LABEL = 'Tonacja';
export const SLOWER = 'Wolniej';
export const FASTER = 'Szybciej';
export const KEY_DOWN = 'Tonacja niżej';
export const KEY_UP = 'Tonacja wyżej';
export const OPENING_MIC = 'Włączam mikrofon…';
export const SAVING = 'Zapisuję…';
export const MINUTES_NOT_COUNTED = 'Minuty nie były liczone, bo nie było mikrofonu.';

export const tempoLabel = (bpm: number) => `${bpm} BPM`;

/** Why minutes are not counted while the music plays. */
export function micOffMessage(mic: Exclude<MicStatus, 'pending' | 'listening'>): string {
  const reason = {
    denied: MIC_MESSAGES.denied,
    unavailable: MIC_MESSAGES.unavailable,
    failed: MIC_MESSAGES.other,
  }[mic];
  return `Podkład gra, ale minuty nie są liczone. ${reason}`;
}
