<!-- preview-link -->

**What this delivers:** W „Razem" widać teraz tempo, w jakim gra pokój, obok tempa podkładu. Wybierasz, skąd słychać podkład: z głośnika, ze słuchawek albo wcale (bez podkładu). Mikrofon włącza się dopiero po wyborze słuchawek lub „bez podkładu" i wyłącza po powrocie na głośnik albo po zakończeniu gry; przy głośniku mikrofon w ogóle nie jest używany. Styl, tempo i tonacja pokoju nadal się nie zmieniają, nic się nie zapisuje i nic nie jest wysyłane. Ta część opiera się na poprzedniej i trafi do aplikacji po niej. Razem z poprzednimi częściami kończy to zmianę: tempo widać w Graj, Dograj się i Razem.

**Your decision is needed on:**
- Wybór „głośnik / słuchawki / bez podkładu" to nasza propozycja po próbach z 22 grudnia, nie została od Was potwierdzona. Przy głośniku nie pokazujemy liczby, bo głośnik zagłusza cichy instrument. Dajcie znać, czy ten podział Wam odpowiada.
- Próg, od którego pokazujemy tempo, dobraliśmy na nagraniach sztucznych, nie na prawdziwym graniu. Prosimy o sprawdzenie na telefonie z prawdziwym instrumentem, czy liczba zgadza się z tym, co grasz.
- W „Dograj się" nad cudzym nagraniem nie znamy tempa wyjściowego, więc liczba może wyjść dwa razy za wolna lub za szybka; zostawiliśmy to bez korekty i pokazujemy samo Twoje tempo.
- W „Razem" nie wiemy jeszcze, czy włączenie mikrofonu na iPhonie zmienia głośność lub rytm podkładu tak, że to słychać. Potrzebny jest test na iPhonie.
- Pomysł opiera się na poprawce z mikrofonem telefonu przy słuchawkach (PR nr 79), która nie była jeszcze sprawdzona z AirPodsami. Warto to sprawdzić razem z tą zmianą.

## QA brief (for the preview check)
- **Applies to browser QA:** yes
- **Preview URL / entry route:** filled by CI; ekran Razem (z ekranu głównego, pokój z linku). To jest kolejna część: test na jej własnym podglądzie, który zawiera już poprzednie części; tamte są sprawdzane osobno.
- **Log in as:** none, public page
- **Test data / state needed:** dwa okna lub dwa telefony w jednym pokoju (link pokoju); przy pytaniu o mikrofon zezwolić na dostęp (bez prawdziwego instrumentu liczba tempa może się nie pokazać, to normalne)
- **Steps and expected result:**
  1. Otwórz pokój w Razem i zacznij grę -> podkład gra, widać panel „Twoje tempo" z trzema wyborami (Głośnik, Słuchawki, bez podkładu), zaznaczony jest Głośnik, liczby nie ma, jest podpowiedź, co zmienić
  2. Przy głośniku sprawdź, czy przeglądarka pyta o mikrofon -> nie pyta
  3. Wybierz „Słuchawki" -> przeglądarka pyta o mikrofon; po zgodzie widać tempo pokoju obok tempa podkładu albo krótki neutralny komunikat, gdy nie słychać wyraźnego grania; podkład gra dalej
  4. Wybierz „bez podkładu" -> podkład cichnie, tempo nadal jest czytane
  5. Wróć na „Głośnik" -> podkład wraca, liczba znika, mikrofon się wyłącza
  6. Odmów dostępu do mikrofonu przy wyborze słuchawek -> widać zwykłe wyjaśnienie o mikrofonie, a podkład gra dalej
  7. Sprawdź, czy w trakcie gry są przyciski zmiany stylu, tempa lub tonacji -> nie ma ich
  8. Na ekranie 390 px szerokości i węższym -> panel mieści się, tekst jest czytelny, a przyciski wyboru są łatwe do trafienia
- **Also check (regression):** wspólny start w pokoju z dwóch telefonów, przycisk Skończ i „Dołącz ponownie"
- **Out of scope / not verified:** czy tempo wiernie śledzi grę prawdziwego instrumentu, zachowanie mikrofonu na iPhonie (głośność i rytm podkładu) i wspólna liczba w pokoju z kilku telefonów (wymagają telefonów, do sprawdzenia ręcznie)

**Status:** Ready to merge once you have checked the preview.
