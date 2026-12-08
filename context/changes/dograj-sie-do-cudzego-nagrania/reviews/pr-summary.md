<!-- preview-link -->

**Co to daje:** W „Dograj się” można teraz nagrywać nie tylko do podkładu, ale też do nagrania od kolegi lub nauczyciela. Plik z nagraniem wczytuje się z telefonu („Wczytaj nagranie”), potem nagrywa się swoją ścieżkę i odsłuchuje całość. Gotowe nagranie można wysłać dalej jako jeden plik dźwiękowy („Udostępnij”, potem „Wyślij plik”), a następna osoba może się do niego dograć. Nic nie trafia na serwer: nagrania zostają na telefonie i przekazuje się je ręcznie. Ta część opiera się na poprzedniej („Dograj się do podkładu”) i zostanie wydana po niej.

## QA brief (for the preview check)
- **Applies to browser QA:** yes
- **Preview URL / entry route:** filled by CI; ekran startowy → „Dograj się”. Testuj na podglądzie tego PR-a: zawiera już poprzednią część, na której się opiera („Dograj się do podkładu”). Tamtą część sprawdza się w jej własnym PR-ze.
- **Log in as:** none, public page
- **Test data / state needed:** dowolny krótki plik dźwiękowy (WAV, MP3 lub M4A, od 2 sekund do 5 minut) zapisany na urządzeniu; dostęp do mikrofonu
- **Steps and expected result:**
  1. „Dograj się” → wybierz instrument → widać pytanie „Do czego nagrywasz?”, domyślnie zaznaczone „Do podkładu”, a ekran podkładu wygląda jak dotąd
  2. Wybierz „Do nagrania” → widać tekst, że nie ma jeszcze wczytanych nagrań, i przycisk „Wczytaj nagranie”
  3. „Wczytaj nagranie” → wybierz plik → nagranie pojawia się na liście z nazwą i długością i jest zaznaczone
  4. Wczytaj plik, który nie jest dźwiękiem (np. tekst z końcówką .mp3) → zrozumiały komunikat, że nie da się go odczytać, z podpowiedzią; nic się nie psuje
  5. „Nagrywaj” → krótko „Zaraz start…”, potem gra nagranie kolegi i biegnie czas → „Skończ” → „Nagranie zapisane na tym telefonie.”
  6. „Odsłuchaj całość” → słychać nagranie kolegi razem ze swoim, równo w czasie
  7. Odśwież stronę → wczytane nagranie i nagranie z jego nazwą nadal są na liście
  8. „Udostępnij” → „Przygotowuję plik…” → „Wyślij plik” → otwiera się okno udostępniania telefonu albo pobiera się plik .wav, który można wczytać przez „Wczytaj nagranie”
  9. Usuń wczytane nagranie → pojawia się pytanie, które mówi, że znikną też nagrania zrobione do niego; po potwierdzeniu znika ono i te nagrania
  10. Na telefonie: wybór „Do podkładu / Do nagrania” i lista nagrań są czytelne z odległości ręki i łatwe do kliknięcia, trzymając instrument
- **Also check (regression):** „Dograj się” z podkładem (nagranie, odsłuch, usuwanie), „Graj”, dziennik ćwiczeń i zliczanie zagranych minut, udostępnianie karty postępów
- **Out of scope / not verified:** tylko na prawdziwych telefonach (iPhone i Android, aplikacja zainstalowana na ekranie): czy nagranie przez głośnik brzmi równo w czasie, wczytanie pliku odebranego z komunikatora i wysłanie całości na drugi telefon, wiadomość głosowa z komunikatora (wczytuje się albo pokazuje komunikat z podpowiedzią). Otwieranie Grajka bezpośrednio z menu „Udostępnij” innej aplikacji nie jest częścią tej zmiany.

**Status:** Jeszcze niegotowe: poprawiamy jeden błąd przy wysyłaniu pliku po nagraniu kolejnej próby.
