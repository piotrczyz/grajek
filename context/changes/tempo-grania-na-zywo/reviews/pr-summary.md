<!-- preview-link -->

**What this delivers:** W Grajku widać teraz tempo, w jakim grasz, obok tempa ustawionego w podkładzie. Gracz wybiera, skąd słychać podkład: z głośnika, ze słuchawek albo wcale (wtedy podkład jest wyciszony, a akordy dalej idą). Liczba pojawia się przy słuchawkach lub bez podkładu, bo głośnik zagłusza cichy instrument. Przy wyłączonym podkładzie nie ma gry w odpowiedzi, a powrót podkładu na głośnik nie jest liczony jako granie. Wszystko liczy się w telefonie, dźwięk nie jest wysyłany ani zapisywany. Ta część opiera się na poprzedniej i trafi do aplikacji po niej.

## QA brief (for the preview check)
- **Applies to browser QA:** yes
- **Preview URL / entry route:** filled by CI; ekran Graj (start z ekranu głównego). To jest kolejna część: test na jej własnym podglądzie, który zawiera już poprzednią część; tamta jest sprawdzana osobno.
- **Log in as:** none, public page
- **Test data / state needed:** none; przy pytaniu o mikrofon zezwolić na dostęp (bez prawdziwego instrumentu liczba tempa może się nie pokazać, to normalne)
- **Steps and expected result:**
  1. Otwórz Graj i dotknij Start -> podkład gra, pod akordem widać panel „Twoje tempo” z trzema wyborami (Głośnik, Słuchawki, Bez podkładu), zaznaczony jest Głośnik, a liczby nie ma; jest podpowiedź, co zmienić
  2. Wybierz „Słuchawki” -> podkład gra dalej; panel pokazuje tempo ustawione w podkładzie, a obok miejsce na Twoje tempo albo krótki neutralny komunikat, gdy nie słychać wyraźnego grania
  3. Zmień tempo podkładu -> tempo ustawione w panelu zmienia się razem z nim
  4. Wybierz „Bez podkładu” -> podkład cichnie, akordy nadal się zmieniają, przycisk gry w odpowiedzi znika, pozostałe przyciski zostają
  5. Wróć na „Głośnik” -> podkład wraca, liczby tempa znowu nie ma
  6. Odmów dostępu do mikrofonu i wybierz „Słuchawki” -> widać zwykłe wyjaśnienie o mikrofonie, a Graj dalej gra
  7. Na ekranie 390 px szerokości i węższym -> panel mieści się, tekst jest czytelny, a przyciski wyboru są łatwe do trafienia
- **Also check (regression):** licznik „Słyszę, że grasz”, zmiana stylu i tonacji, przycisk Stop i zapis sesji
- **Out of scope / not verified:** czy tempo wiernie śledzi grę prawdziwego instrumentu w słuchawkach (wymaga telefonu, do sprawdzenia ręcznie); Dograj się i Razem dostaną ten element w kolejnych częściach

**Status:** Ready to merge once you have checked the preview.
