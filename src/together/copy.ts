/** Polish texts of the Together screen shown to the player. */

export const TITLE = 'Razem';
export const INTRO = 'Wszyscy grają do tego samego podkładu na własnych telefonach.';
export const BACK = 'Wróć';
export const STYLE_LABEL = 'Styl';
export const TEMPO_LABEL = 'Tempo';
export const KEY_LABEL = 'Tonacja';
export const SLOWER = 'Wolniej';
export const FASTER = 'Szybciej';
export const KEY_DOWN = 'Tonacja niżej';
export const KEY_UP = 'Tonacja wyżej';
export const CODE_LABEL = 'Kod pokoju';
export const SHARE = 'Udostępnij';
export const COPY_LINK = 'Skopiuj link';
export const LINK_COPIED = 'Link skopiowany';
export const SHARE_FAILED = 'Nie udało się udostępnić. Przepisz kod ręcznie.';
export const HAVE_CODE = 'Masz kod?';
export const JOIN = 'Dołącz';
export const CODE_INVALID = 'Ten kod nie pasuje. Sprawdź go jeszcze raz.';
export const OWN_ROOM = 'Zrób własny pokój';
export const JOINED_NOTE = 'To ustawienia z kodu. Żeby je zmienić, zrób własny pokój.';
export const START = 'Graj razem';
export const GETTING_READY = 'Zaraz zaczynamy…';
export const CHORD_LABEL = 'Teraz gra akord';
export const NEXT_CHORD = 'Następny akord';
export const STOP_LABEL = 'Skończ';
export const REJOIN = 'Dołącz ponownie';
export const LOCKED_NOTE = 'W trakcie gry styl, tempo i tonacja się nie zmieniają. Żeby je zmienić, skończ i zrób nowy pokój.';
export const ENDED = 'Podkład się skończył.';

export const tempoLabel = (bpm: number) => `${bpm} BPM`;
export const waitingMessage = (seconds: number) => `Wchodzimy za ${seconds} s`;
export const barMessage = (bar: number, total: number) => `Takt ${bar} z ${total}`;

/** Atlas look only: the small captions above the big values. */
export const INTRO_KICKER = 'Jeden pokój';
export const JOINED_KICKER = 'Dołączono do pokoju';
export const ROOM_KICKER = 'Pokój';
export const SYNC_KICKER = 'Początek taktu';
export const BEATS_LABEL = 'Pierwsze uderzenie z czterech';
