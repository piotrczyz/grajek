<!-- preview-link -->

**Co to daje:** W ekranie Graj, pod listą instrumentów, jest teraz dodatkowy przycisk „Sprawdź melodię”. Gracz wybiera instrument i jedną z dwóch melodii („Wlazł kotek” albo „Panie Janie”), widzi jej nuty, gra do metronomu, a potem czyta opis słowami: ile nut zgadza się z nutami i które wyszły inaczej (za wcześnie, za późno, inna nuta, pominięta, dodatkowa). Bez procentów i bez wysyłania czegokolwiek z telefonu. Gdy aplikacja nie słyszy gry wyraźnie, mówi wprost, że nie udało się jej rozpoznać, zamiast zgadywać. Ekran startowy się nie zmienia. Ta część opiera się na poprzedniej (ekran Graj) i trafi do aplikacji po niej.

## QA brief (for the preview check)
- **Applies to browser QA:** yes
- **Preview URL / entry route:** filled by CI; start na `/`, potem Graj (`#graj`) i „Sprawdź melodię” (`#melodia`). Testujemy na podglądzie tego PR-a, który zawiera już ekran Graj z poprzedniej części; tamta część jest sprawdzana na swoim własnym PR-ze.
- **Log in as:** none, public page
- **Test data / state needed:** zgoda na mikrofon w przeglądarce; do pełnego sprawdzenia telefon i prawdziwy instrument melodyczny (np. flet, skrzypce)
- **Steps and expected result:**
  1. Otwórz stronę startową na telefonie (ok. 360 px szerokości) -> są trzy wejścia i link do dziennika, nie ma czwartego wejścia z melodią
  2. Wejdź w Graj -> pod siatką instrumentów, nad „Wróć”, jest przycisk „Sprawdź melodię”, nic nie gra
  3. Stuknij „Sprawdź melodię” -> pytanie „Na czym grasz?” z instrumentami bez perkusji
  4. Wybierz instrument -> nuty melodii na białej karcie, wybór „Wlazł kotek” / „Panie Janie”, duży przycisk Start
  5. Stuknij Start i zagraj „Wlazł kotek” z nut -> odliczanie, metronom, nagranie kończy się samo; potem zdanie „Zgodnie z nutami: N z M” i lista nut, które wyszły inaczej, opisanych słowami; nigdzie znaku „%”
  6. Stuknij Start i zamiast grać mów w cichym pokoju -> komunikat, że nie udało się rozpoznać gry, z podpowiedzią, bez listy „złych” nut
  7. Sprawdź „Zagraj jeszcze raz”, „Zmień melodię” i „Wróć” -> powtórka, powrót do wyboru melodii, powrót do Graj (mikrofon przestaje być używany)
- **Also check (regression):** zwykłe granie w Graj (wybór instrumentu startuje podkład); dziennik ćwiczeń
- **Out of scope / not verified:** jakość rozpoznawania na prawdziwym instrumencie da się ocenić tylko na telefonie, nie w przeglądarce testowej

**Status:** Gotowe do scalenia po sprawdzeniu podglądu.
