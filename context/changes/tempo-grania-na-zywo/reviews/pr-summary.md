<!-- preview-link -->

**What this delivers:** W „Dograj się” widać teraz tempo, w jakim grasz podczas nagrywania, obok tempa ustawionego w podkładzie. Przed nagraniem wybierasz, skąd słychać podstawę: z głośnika lub ze słuchawek; w trakcie nagrywania wybór jest zablokowany. Liczba pojawia się tylko przy słuchawkach, bo głośnik zagłusza cichy instrument. Zapisane nagranie jest takie samo jak dotąd. Przy cudzym nagraniu jako podstawie nie ma tempa ustawionego, więc pokazuje się samo Twoje tempo. Wszystko liczy się w telefonie, dźwięk nie jest wysyłany ani zapisywany. Ta część opiera się na poprzedniej i trafi do aplikacji po niej.

## QA brief (for the preview check)
- **Applies to browser QA:** yes
- **Preview URL / entry route:** filled by CI; ekran Dograj się (z ekranu głównego). To jest kolejna część: test na jej własnym podglądzie, który zawiera już poprzednią część; tamta jest sprawdzana osobno.
- **Log in as:** none, public page
- **Test data / state needed:** none; przy pytaniu o mikrofon zezwolić na dostęp (bez prawdziwego instrumentu liczba tempa może się nie pokazać, to normalne)
- **Steps and expected result:**
  1. Otwórz Dograj się, wybierz instrument -> widać panel „Twoje tempo” z dwoma wyborami (Głośnik, Słuchawki), zaznaczony jest Głośnik, liczby nie ma, jest podpowiedź, co zmienić
  2. Wybierz „Słuchawki” i dotknij Nagrywaj -> po odliczaniu nagranie rusza, a w panelu widać tempo ustawione w podkładzie i Twoje tempo albo krótki neutralny komunikat, gdy nie słychać wyraźnego grania
  3. W trakcie nagrywania spróbuj zmienić wybór -> przyciski wyboru są zablokowane
  4. Skończ nagranie -> nagranie zapisuje się i odtwarza jak dotąd
  5. Nagraj z głośnikiem (bez zmiany wyboru) -> nagranie działa jak dotąd, liczby tempa nie ma
  6. Odmów dostępu do mikrofonu -> widać zwykłe wyjaśnienie o mikrofonie
  7. Na ekranie 390 px szerokości i węższym -> panel mieści się, tekst jest czytelny, a przyciski wyboru są łatwe do trafienia
- **Also check (regression):** wybór stylu i tempa podkładu przed nagraniem, odsłuch całości, zapis nagrania po odświeżeniu strony
- **Out of scope / not verified:** czy tempo wiernie śledzi grę prawdziwego instrumentu w słuchawkach i czy nagranie brzmi tak samo (wymaga telefonu, do sprawdzenia ręcznie); Razem dostanie ten element w kolejnej części

**Status:** Ready to merge once you have checked the preview.
