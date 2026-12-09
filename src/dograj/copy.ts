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

/** Choice of the base, S-07. */
export const BASE_CHOICE = 'Do czego nagrywasz?';
export const BASE_BACKING = 'Do podkładu';
export const BASE_TRACK = 'Do nagrania';
export const TRACKS_TITLE = 'Nagrania od innych';
export const NO_TRACKS = 'Nie masz jeszcze wczytanych nagrań. Poproś kolegę lub nauczyciela o plik z nagraniem.';
export const LOAD_TRACK = 'Wczytaj nagranie';
export const LOADING_TRACK = 'Wczytuję…';
export const TRACK_COUNT_IN = 'Zaraz start…';
export const DELETE_TRACK_LABEL = (title: string) => `Usuń nagranie ${title}`;

/** The confirmation of deleting a loaded recording names the takes that go with it. */
export const deleteTrackConfirm = (takes: number) =>
  takes === 0
    ? 'Usunąć to nagranie z telefonu?'
    : `Usunąć to nagranie z telefonu? Razem z nim znikną też twoje nagrania zrobione do niego (${takes}).`;

export const IMPORT_ERRORS = {
  'too-big': 'Ten plik jest za duży, żeby go wczytać.',
  unreadable:
    'Nie umiem odczytać tego pliku. Zapisz go najpierw na telefonie i spróbuj jeszcze raz albo poproś o plik MP3, M4A lub WAV.',
  'too-long': 'To nagranie jest dłuższe niż 5 minut, więc go nie wczytałem.',
  'too-short': 'To nagranie jest krótsze niż 2 sekundy, więc go nie wczytałem.',
  'save-failed': 'Nie udało się zapisać nagrania na telefonie. Sprawdź, czy jest wolne miejsce.',
} as const;

/** Sharing the whole as one file. */
export const SHARE = 'Udostępnij';
export const SHARE_PREPARING = 'Przygotowuję plik…';
export const SHARE_SEND = 'Wyślij plik';
export const SHARE_FAILED = 'Nie udało się przygotować pliku do wysłania.';
export const SHARE_TITLE_TEXT = 'Nagranie z Grajka';

/** One line about a saved take over a loaded recording: date, title, instrument. */
export const trackTakeSummary = (date: string, title: string, instrument: string) =>
  `${date} · ${title} · ${instrument}`;

/** Rows of the recording and take views (atlas design). */
export const INSTRUMENT_ROW = 'Instrument';
export const BASE_ROW = 'Ścieżka bazowa';
export const BASE_ART = 'Twoja partia';
export const RECORD_TO_ROW = 'Nagrywasz do';
