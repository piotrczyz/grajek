<!-- preview-link -->

**Co to daje:** Po zakończeniu grania z podkładem gracz od razu widzi „Migawkę”: ile minut zagrał, w jakim tempie, jakich dźwięków i jakiej skali użył (dla instrumentów grających jeden dźwięk naraz), co się zmieniło od ostatniego razu i jedną propozycję na następny raz. Gdy program nie jest pewny dźwięków, mówi to wprost zamiast zgadywać. Migawka jest liczona na telefonie, bez internetu, oznaczona jako napisana przez program, duża i czytelna z pulpitu, bez kolorów. Ta część opiera się na poprzedniej (granie z podkładem) i wchodzi po niej.

**Status:** Jeszcze nie gotowe: poprawiamy trzy drobne rzeczy (pewność zapisu minut przy nagłym zamknięciu aplikacji, odporność na błąd rozpoznawania i nazwę równoległej tonacji molowej przy E-dur i H-dur).

## QA brief (for the preview check)
- **Applies to browser QA:** yes
- **Preview URL / entry route:** filled by CI; strona główna `/`, przycisk „Graj”. Testuj na podglądzie tego PR-a: zawiera już poprzednią część (granie z podkładem), którą sprawdza się na jej własnym PR-ze.
- **Log in as:** none, public page
- **Test data / state needed:** zgoda na mikrofon; do sprawdzenia dźwięków potrzebny prawdziwy instrument grający jeden dźwięk naraz (np. flet, skrzypce)
- **Steps and expected result:**
  1. Graj -> wybierz „Gitara” -> zagraj chwilę -> Skończ -> pod informacją o zapisaniu widać kartę „Migawka” z dopiskiem „Napisane przez program na Twoim telefonie”, wierszami Zagrane, Tempo (w BPM), zdaniem, że dla tego instrumentu opisywane są tylko minuty i tempo, „Co się zmieniło” oraz „Na następny raz”
  2. Graj -> „Flet” -> jeden długi dźwięk albo cisza z podkładem -> Skończ -> migawka mówi, że nie rozpoznała dźwięków wystarczająco pewnie, i proponuje ustawić telefon bliżej instrumentu; brak wiersza „Skala”
  3. Druga sesja na tym samym instrumencie -> w „Co się zmieniło” jest porównanie z poprzednią sesją albo „Podobnie jak ostatnio” (przy pierwszej: „To pierwsza migawka”)
  4. Telefon na pulpicie ok. 1 m od grającego -> migawkę da się przeczytać bez brania telefonu do ręki, a ekran nie gaśnie przez co najmniej minutę
  5. Prawdziwy instrument jednogłosowy w cichym pokoju, z podkładem -> wiersz „Dźwięki” zgadza się z tym, co było grane; telefon daleko albo w hałasie -> migawka mówi, że nie rozpoznała
  6. Widok w skali szarości -> w migawce nic nie ginie
- **Also check (regression):** dziennik ćwiczeń i karta zagranych minut działają jak wcześniej; minuty z sesji Graj nadal się zapisują; podgląd `?spike=nuty` działa
- **Out of scope / not verified:** tygodniowy raport i migawka pisana przez model (osobne części); poprawność rozpoznawania dźwięków w trudnych warunkach to dopiero test T2, a przeglądarka z wirtualnym mikrofonem nie sprawdzi kroków 4 i 5
