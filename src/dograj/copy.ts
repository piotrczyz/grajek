/** Polish texts of the Dograj się screen shown to the player. */
import { MIC_MESSAGES, clockLabel, type MicErrorKind } from '../played-minutes/index.ts';

export const TITLE = 'Dograj się';
export const CHOOSE_INSTRUMENT = 'Na czym grasz?';
export const BACK = 'Wróć';
export const RECORD = 'Nagrywaj';
export const STOP_RECORDING = 'Skończ';
export const LISTEN = 'Odsłuchaj całość';
export const STOP_LISTENING = 'Zatrzymaj';
export const AGAIN = 'Nagraj jeszcze raz';
export const HEADPHONES_TIP = 'W słuchawkach przewodowych nagrasz tylko swój instrument.';
export const PREPARING = 'Przygotowuję podkład…';
export const COUNT_IN = 'Odliczam jeden takt…';
export const RECORDING = 'Nagrywam';
export const FINISHING = 'Zapisuję nagranie…';
export const PREPARE_FAILED = 'Nie udało się przygotować nagrywania na tym telefonie.';
export const SAVED = 'Nagranie zapisane na tym telefonie.';
export const SAVE_FAILED = 'Nie udało się zapisać nagrania na telefonie. Możesz je jeszcze odsłuchać, dopóki nie wyjdziesz.';
export const TOO_SHORT = 'To nagranie było krótsze niż odliczanie, więc go nie zapisałem.';
export const PLAY_FAILED = 'Nie udało się odtworzyć nagrania.';
export const TAKES_TITLE = 'Twoje nagrania';
export const NO_TAKES = 'Nie masz jeszcze nagrań.';
export const DELETE = 'Usuń';
export const DELETE_CONFIRM = 'Tak, usuń';
export const DELETE_KEEP = 'Zostaw';
export const STYLE_LABEL = 'Styl';
export const TEMPO_LABEL = 'Tempo';
export const KEY_LABEL = 'Tonacja';

/** Why the recording did not start; the microphone wording is the same as in Graj. */
export const micFailedMessage = (kind: MicErrorKind) => MIC_MESSAGES[kind];

export const timerLabel = (ms: number) => `${RECORDING}: ${clockLabel(ms)}`;

export const takeLength = (ms: number) => clockLabel(ms);

/** One line about a saved take: date, style, tempo, instrument. */
export const takeSummary = (date: string, style: string, bpm: number, instrument: string) =>
  `${date} · ${style} · ${bpm} BPM · ${instrument}`;
