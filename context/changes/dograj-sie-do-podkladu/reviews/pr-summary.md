<!-- preview-link -->

**Co to daje:** Na ekranie startowym działa już „Dograj się”. Wybierasz instrument, styl, tempo i tonację, nagrywasz swoją partię do podkładu (po jednym takcie odliczania) i odsłuchujesz całość: podkład razem z Twoim nagraniem. Nagrania zostają na telefonie, można je odtworzyć albo usunąć, a minuty grania z nagrania liczą się w dzienniku tak jak w „Graj”. Ta część opiera się na poprzedniej („Graj z podkładem”) i trafi do aplikacji po niej.

## QA brief (for the preview check)
- **Applies to browser QA:** yes
- **Preview URL / entry route:** filled by CI; `#dograj` (ze strony startowej: „Dograj się”). Testuj na podglądzie tego PR-a: zawiera już część „Graj z podkładem”, na której się opiera; tamtą część sprawdza się w jej własnym PR-ze.
- **Log in as:** none, public page
- **Test data / state needed:** zgoda na mikrofon w przeglądarce; do sprawdzenia zgrania najlepiej prawdziwy telefon (Android i iPhone) z instrumentem, raz ze słuchawkami przewodowymi, raz przez głośnik.
- **Steps and expected result:**
  1. Strona startowa -> „Dograj się” jest aktywne, „wkrótce” zostaje tylko przy „Razem”.
  2. „Dograj się” -> wybierz instrument -> widać styl, tempo, tonację, wskazówkę o słuchawkach i przycisk „Nagrywaj”.
  3. „Nagrywaj” -> „Przygotowuję podkład…”, potem odliczanie i licznik czasu; stylu, tempa i tonacji nie da się zmienić w trakcie.
  4. Zagraj kilkanaście sekund, „Skończ” -> komunikat o zapisaniu, przyciski „Odsłuchaj całość” i „Nagraj jeszcze raz”.
  5. „Odsłuchaj całość” -> słychać podkład i swoje nagranie razem, w jednym tempie (przez głośnik podkład słychać też w nagraniu, ale w rytmie).
  6. Ekran jest czytelny z odległości ręki, a przyciski łatwo trafić, trzymając instrument.
  7. Odśwież stronę -> nagranie jest na liście „Twoje nagrania” i odtwarza się ponownie.
  8. „Usuń” -> pojawia się potwierdzenie; „Tak, usuń” -> nagranie znika z listy.
  9. Dziennik ćwiczeń -> karta minut grania pokazuje czas z nagrania.
- **Also check (regression):** ekran „Graj” (przyciski tempa i tonacji), dziennik ćwiczeń, strona startowa.
- **Out of scope / not verified:** nagrywanie do cudzej ścieżki, eksport i udostępnianie nagrań (kolejny etap); w samej przeglądarce na komputerze nie da się ocenić zgrania tak jak na telefonie.

**Status:** Jeszcze niegotowe: poprawiamy dwa komunikaty, gdy nagrywanie nie może wystartować albo zostanie przerwane podczas przygotowania podkładu.
