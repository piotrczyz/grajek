<!-- preview-link -->

**Co to daje:** Po zakończonym tygodniu (od poniedziałku do niedzieli) ekran startowy pokazuje krótki „Raport tygodnia”: ile minut i w ilu dniach grałeś, tempo, instrumenty, dźwięki, co się zmieniło względem Twojego własnego poprzedniego tygodnia i jedną propozycję na kolejny tydzień. Raport jest wyraźnie oznaczony jako napisany przez program na telefonie i powstaje według stałych reguł: bez modelu językowego, nic nie wychodzi z telefonu i nikt nie jest porównywany z innymi graczami. Po tygodniu bez grania pojawia się tylko jedno spokojne zdanie, bez nacisku. Ta część rozszerza poprzednią (podsumowanie po graniu) i trafia na produkcję po niej.

## QA brief (for the preview check)
- **Applies to browser QA:** yes
- **Preview URL / entry route:** filled by CI; `/` (ekran startowy). Testujemy na podglądzie tego PR-a, który zawiera już poprzednią część (podsumowanie po graniu); tamta część jest sprawdzana w swoim własnym PR-ze.
- **Log in as:** none, public page
- **Test data / state needed:** Raport liczy się z sesji zapisanych w przeglądarce w poprzednim tygodniu (pon.–niedz.). Najprościej: zagrać kilka minut w „Graj”, a potem ustawić zegar urządzenia na dzień w następnym tygodniu; albo wpisać sesje do bazy przeglądarki `grajek`, magazyn `playSessions`, z datami z poprzedniego tygodnia i tygodnia przed nim.
- **Steps and expected result:**
  1. Świeża przeglądarka bez żadnych sesji, otwórz ekran startowy -> trzy wejścia i link „Dziennik ćwiczeń”, brak karty „Raport tygodnia”.
  2. Z sesjami w poprzednim tygodniu (jedna z „Graj”, jedna bez) i jedną w tygodniu wcześniej, otwórz ekran startowy -> pod linkiem „Dziennik ćwiczeń” karta „Raport tygodnia” z datami poprzedniego tygodnia (np. „30 listopada – 6 grudnia”), napisem „Napisane przez program na Twoim telefonie” i wierszami Zagrane (minuty i dni), Tempo, Co się zmieniło oraz Na następny tydzień.
  3. Z sesjami tylko sprzed dwóch tygodni -> karta pokazuje wyłącznie zdanie „W zeszłym tygodniu nie było grania. Podkład czeka, kiedy zechcesz.”
  4. Przeczytaj raport -> brzmi jak opis, nie ocena; żadna informacja nie zależy od koloru; brak porównania z innymi graczami, rankingów i serii.
  5. Na telefonie (ok. 390 px szerokości) kliknij „Dziennik ćwiczeń”, wróć i otwórz „Graj” -> dziennik i Graj działają jak wcześniej, karta nie zasłania wejść.
- **Also check (regression):** wejścia ekranu startowego, dziennik ćwiczeń, ekran Graj i podsumowanie po graniu.
- **Out of scope / not verified:** sprawdzenie na prawdziwym telefonie po prawdziwym tygodniu grania (raport w poniedziałek, tydzień bez grania, dwa ciche tygodnie bez raportu) wymaga upływu czasu i zostaje do ręcznej weryfikacji.

**Status:** Gotowe do scalenia po sprawdzeniu podglądu.
