/** Polish texts of the player's own pieces. */
import { plural } from '../melodia/copy.ts';
import type { NoteValue } from './piece.ts';
import type { ReadErrorKind } from './readPhoto.ts';

export const TITLE = 'Moje utwory';
export const BACK = 'Wróć';
export const EMPTY = 'Zrób zdjęcie nut, a Grajek je przeczyta. Potem zagrasz do nich z metronomem.';
export const TAKE_PHOTO = 'Zrób zdjęcie nut';
export const CHOOSE_PHOTO = 'Wybierz z galerii';
export const PHOTO_TIP =
  'Jedna strona, jedna linia melodii, równo i w dobrym świetle. Nuty drukowane, nie pisane ręcznie.';
export const PHOTO_PRIVACY =
  'Fotografuj same nuty, bez ludzi i nazwisk. Zdjęcie jest na serwerze tylko na czas odczytu. Utwór zostaje na tym telefonie.';
export const YOUR_PIECES = 'Zapisane';
export const LOAD_FAILED = 'Nie udało się wczytać utworów. Zamknij Grajka i otwórz go jeszcze raz.';

export const READING = 'Czytam nuty…';
export const READING_NOTE = 'To trwa zwykle kilkanaście sekund, a czasem dłużej, gdy serwer dopiero wstaje.';
export const CANCEL = 'Przerwij';
export const TRY_AGAIN = 'Wyślij jeszcze raz';
export const READ_ERROR_TEXT: Record<ReadErrorKind, string> = {
  offline: 'Nie ma połączenia z internetem. Do odczytu zdjęcia jest potrzebne.',
  unavailable: 'Odczyt nut jeszcze nie działa. Spróbuj później.',
  busy: 'Dużo zdjęć naraz. Spróbuj za godzinę.',
  'too-large': 'To zdjęcie jest za duże. Zrób nowe.',
  'bad-image': 'Nie umiem otworzyć tego pliku. Wybierz zwykłe zdjęcie.',
  'no-notes': 'Nie widzę tu nut. Zrób zdjęcie z bliska, równo i w dobrym świetle.',
  'too-long': 'Za dużo nut na jednym zdjęciu. Sfotografuj jedną stronę albo jej część.',
  failed: 'Nie udało się odczytać nut. Spróbuj jeszcze raz albo zrób nowe zdjęcie.',
};

export const CHECK_TITLE = 'Sprawdź nuty';
export const EDIT_TITLE = 'Popraw nuty';
export const CHECK_INTRO = 'Porównaj z kartką i posłuchaj. Dotknij nuty, żeby ją poprawić.';
export const NAME = 'Nazwa';
export const DEFAULT_NAME = 'Mój utwór';
export const INSTRUMENT = 'Na jaki instrument są te nuty?';
export const METER = 'Metrum';
export const STAFF = 'Nuty';
export const LISTEN = 'Posłuchaj';
export const LISTEN_FROM = (bar: number) => `Posłuchaj od taktu ${bar}`;
export const STOP = 'Stop';
export const SAVE = 'Zapisz utwór';
export const SAVE_FAILED = 'Nie udało się zapisać. Spróbuj jeszcze raz.';
export const DISCARD_QUESTION = 'Wyjść bez zapisywania?';
export const DISCARD = 'Wyjdź bez zapisywania';
export const KEEP_EDITING = 'Zostań';

export function wrongBarsText(bars: number[]): string {
  const list = bars.map((bar) => bar + 1).join(', ');
  return bars.length === 1
    ? `Takt ${list} ma złą długość. Porównaj go z kartką.`
    : `${bars.length} ${plural(bars.length, 'takt ma', 'takty mają', 'taktów ma')} złą długość: ${list}. Porównaj je z kartką.`;
}

export const FROM_FIRST = 'Popraw nuty po kolei';
export const EDITOR = 'Poprawianie nuty';
export const REST = 'Pauza';
export const PLACE = (bar: number, nr: number) => `Takt ${bar}, znak ${nr}`;
export const PREVIOUS = 'Poprzednia nuta';
export const NEXT = 'Następna nuta';
export const HIGHER = 'Wyżej';
export const LOWER = 'Niżej';
export const LENGTH = 'Długość';
export const VALUE_NAMES: Record<NoteValue, string> = {
  w: 'Cała', h: 'Półnuta', q: 'Ćwierćnuta', '8': 'Ósemka', '16': 'Szesnastka', '32': 'Trzydziestodwójka',
};
export const DOT = 'Z kropką';
export const TIE = 'Łuk';
export const TIE_LABEL = 'Łuk do następnej nuty';
export const ALTER = 'Znak';
export const ALTERS: Array<[alter: number, label: string, name: string]> = [
  [-1, '♭', 'bemol'],
  [0, '♮', 'bez znaku'],
  [1, '♯', 'krzyżyk'],
];
export const ADD = 'Dodaj';
export const ADD_BAR = 'Nowy takt';
export const REMOVE = 'Usuń';
export const UNDO = 'Cofnij';

export const PLAY_BUTTON = 'Start';
export const TEMPO = 'Tempo';
export const SLOWER = 'Wolniej';
export const FASTER = 'Szybciej';
export const WITH_MELODY = 'Melodia';
export const WITH_METRONOME = 'Metronom';
export const COUNT_IN = 'Odliczanie';
export const EDIT = 'Popraw nuty';
export const DELETE = 'Usuń utwór';
export const DELETE_QUESTION = 'Usunąć ten utwór? Nie da się tego cofnąć.';
export const DELETE_YES = 'Tak, usuń';
export const DELETE_NO = 'Zostaw';
export const DELETE_FAILED = 'Nie udało się usunąć. Spróbuj jeszcze raz.';

export const barsText = (bars: number) => `${bars} ${plural(bars, 'takt', 'takty', 'taktów')}`;

export const CREDITS_TITLE = 'Kto czyta nuty';
/** The attribution required by the reader's licences (services/nuty/README.md). */
export const CREDITS = [
  'Uses homr (https://github.com/liebharc/homr), licensed under AGPL-3.0, with the additional permission in its LICENSE_EXCEPTION.md.',
  'homr model weights by the homr contributors, https://github.com/liebharc/homr, licensed under CC BY-SA 4.0.',
];
