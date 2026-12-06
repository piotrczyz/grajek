# Grajek — master plan (wizja 2)

Wersja 0.1, 2026-12-06. Status: szkic do zatwierdzenia przez Piotra. Na tym etapie powstaje tylko specyfikacja i dokumentacja: nic nie implementujemy ani nie wdrażamy.

Źródła:
- brief Piotra z 2026-12-06 (`README.md` w tym katalogu),
- stan aplikacji: repo `piotrczyz/grajek` (PRD v1, roadmapa, ADR 0001 i 0002, `research-motivation.md`),
- researche z 2026-12-06: `research-rynek-monetyzacja.md`, `research-natywna-vs-pwa.md`, `research-nuty-multiplayer-asystent.md`.

Numery progów zaliczenia w spike'ach to propozycje (część pochodzi z researchu, część jest moja). Trzeba je zatwierdzić przed startem danego spike'a, nie po wynikach.

---

## 1. Wizja

Grajek pomaga młodym ludziom wytrwać przy instrumencie i widzieć własny postęp. Łączy świat offline (prawdziwy instrument, nauczyciel, rodzina, wspólne granie) z online (szybka informacja zwrotna o grze, nuty, podkłady, kursy).

Dwa filary:
1. **Nawyk:** regularne ćwiczenie bez presji. To robi dzisiejsza aplikacja.
2. **Postęp:** uczeń gra, aplikacja słucha i od razu pokazuje, co wyszło (melodia, rytm, tempo). To dziś prototyp.

Wszystko inne (nuty, podkłady, kursy, gra zespołowa, asystent) stoi na tych dwóch filarach.

## 2. Zasady produktu

Zasady 1–4 pochodzą z badań zebranych w `research-motivation.md` i z ADR 0002. Piotr potwierdził 2026-12-06, że polegamy na badaniach.

1. **Bez rankingów porównujących dzieci, bez waluty, sklepu i nagród obiecanych z góry.** Oczekiwane nagrody obniżają motywację wewnętrzną dzieci (Deci, Koestner, Ryan 1999). Wytyczne Komisji Europejskiej z 2025 zalecają też domyślne wyłączenie „serii” u małoletnich.
2. **Punkt briefu „tablica wyników, odznaki, trofea” realizujemy jako „Mój postęp”:** własne wyniki w czasie, opanowane utwory, niezapowiedziane odznaki za wysiłek, dorobek, który nigdy nie maleje. Porównanie tylko z samym sobą.
3. **Wynik gry jest informacją, nie nagrodą.** Pokazuje, co poprawić. Nie odblokowuje niczego i nie jest warunkiem dostępu.
4. **Krótkie wizyty.** Aplikacja nie zatrzymuje dziecka przy ekranie dłużej, niż trwa ćwiczenie.
5. **Płaci dorosły, uczeń wchodzi za darmo.** Zakupy tylko za bramką rodzica.
6. **Prywatność:** minimum danych, konto rodzica dla osób poniżej 16 lat, bez reklam i zewnętrznej analityki, bez przechowywania nagrań bez osobnej zgody.
7. **Uczciwe obietnice:** nie obiecujemy grania razem na żywo przez internet na telefonach, dopóki pomiary nie pokażą, że to działa.

## 3. Najważniejsze wnioski z researchu

- **Zarabia jeden model:** subskrypcja płacona przez dorosłego, z planem rodzinnym i zniżką roczną. Mediana konwersji z darmowej wersji to ok. 2%.
- **Nikt duży nie celuje tylko w dzieci.** Yousician zaczynał od dzieci i się wycofał.
- **Klarnet nie jest pustą niszą.** tonestro ocenia grę na żywo na 13 instrumentach dętych i smyczkowych, ma polską wersję. Samo rozpoznawanie dźwięku nie będzie przewagą.
- **Możliwe przewagi Grajka (żadna niepotwierdzona):** polski repertuar i program szkół muzycznych, trójkąt uczeń–rodzic–nauczyciel, etyczna motywacja, drugi głos i gra zespołowa.
- **Polska to ok. 68 tys. uczniów szkół artystycznych I stopnia.** Dobry rynek startowy, za mały na cel końcowy.
- **Marketplace kursów ma problem zimnego startu.** Taniej zacząć od 2–3 kursów zrobionych na zamówienie.
- **PWA czy natywna:** brak opublikowanych pomiarów opóźnień na telefonach, trzeba zmierzyć samemu. Słabości PWA na iPhonie leżą w otoczce (pytanie o mikrofon przy każdym uruchomieniu, ściszanie podkładu przy włączonym mikrofonie, push, brak sklepu). Zalecana droga: zostać przy React, zmierzyć, opakować w Capacitor; natywny moduł audio tylko, gdy pomiary nie przejdą.
- **Granie razem na żywo** wymaga 20–30 ms opóźnienia w jedną stronę. Istniejące rozwiązania wymagają kabla sieciowego i komputera. Realna wersja: partie nagrywane po kolei do wspólnego podkładu, potem tryb „w jednym pokoju”.
- **Nuty:** MusicXML (.mxl) w brzmieniu rzeczywistym z zapisaną transpozycją instrumentu. Drugi głos regułami, z odsłuchem człowieka. Repertuar z domeny publicznej i własnych opracowań; popularne piosenki wymagają umów z wydawcami.
- **Podkłady:** generowane z akordów, bo tylko takie da się zwalniać i transponować.
- **Asystent:** krótkie podsumowanie po ćwiczeniu z danych o grze, bez otwartego czatu, z wglądem rodzica. Koszt modelu poniżej ok. 0,11 USD na gracza miesięcznie przy założeniach z raportu.

## 4. Mapa modułów

| Moduł | Stan dziś | Główne ryzyko |
|---|---|---|
| M1 Nawyk (zapis ćwiczeń, cel tygodniowy, pora, odznaki, karta postępu) | działa w aplikacji | czy dzieci używają tego po kilku tygodniach (brak danych) |
| M2 Ocena gry (melodia, rytm, tempo) | prototyp, 3 melodie, klarnet B | dokładność na prawdziwym instrumencie i telefonie |
| M3 Mój postęp (zamiast rankingu) | częściowo: odznaki i dorobek | czy motywuje bez porównań |
| M4 Biblioteka nut (transpozycja, drugi głos) | brak; melodie wpisane w kod | prawa do repertuaru, jakość drugiego głosu |
| M5 Podkłady w różnych stylach | brak | jakość brzmienia, ściszanie przy mikrofonie w PWA |
| M6 Konta i rodzina (rodzic, zgoda, kilka profili) | brak; dane tylko w telefonie | RODO poniżej 16 lat, zmiana ADR 0001 |
| M7 Płatności i plan rodzinny | brak | czy rodzic zapłaci |
| M8 Nauczyciel i kursy (później marketplace) | brak | zimny start, kruchy kanał |
| M9 Gra zespołowa | brak | fizyka opóźnień; popyt na wersję „po kolei” |
| M10 Asystent | brak | bezpieczeństwo dzieci, realna wartość |
| M11 Platforma (PWA, opakowanie natywne, serwer) | PWA; serwer niewdrożony (plan Spark) | opóźnienia i zgody na iPhonie |

## 5. Spike'i

Każdy spike odpowiada na jedno pytanie i kończy się werdyktem: potwierdzone, częściowo, obalone. Spike'i popytu (P) nie wymagają pisania kodu produktu.

### Popyt i wartość

**P1. Rozmowy problemowe.**
- Pytanie: jaki jest prawdziwy kłopot rodzica i nauczyciela i czym dziś go rozwiązują (w tym tonestro)?
- Test: 10 rozmów z rodzicami uczniów szkół muzycznych i 5 z nauczycielami, według jednego scenariusza.
- Zaliczone, gdy: co najmniej 6 z 10 rodziców samo wymienia problem, który rozwiązuje M1 lub M2.

**P2. Czy rodzic zapłaci za szybką informację zwrotną.**
- Test: prosta strona z ofertą i przedpłatą 49 zł; ocenę nagrań robimy ręcznie.
- Zaliczone, gdy: co najmniej 8 przedpłat na 100 rodziców, którzy zobaczyli ofertę.

**P3. Nauczyciel jako kanał.**
- Test: pilotaż z 10 nauczycielami, którzy zadają ćwiczenia przez Grajka swojej klasie.
- Zaliczone, gdy: 4 nauczycieli wytrwa 4 tygodnie i są 2 listy intencyjne od szkoły niepublicznej lub orkiestry.

**P4. Dlaczego my, a nie tonestro.**
- Test: 5 rodzin używa przez 2 tygodnie tonestro i prototypu Grajka; rozmowa na koniec.
- Zaliczone, gdy: co najmniej 3 rodziny wskazują konkretny powód, by zostać przy Grajku.

**P5. Kurs od muzyka.**
- Test: jeden mini-kurs klarnecisty sprzedawany ze zwykłej strony, bez marketplace'u.
- Zaliczone, gdy: 30 sprzedaży w 30 dni.

**P6. Gra zespołowa „po kolei”.**
- Test: 4 grupy po 3–4 dzieci nagrywają partie do wspólnego podkładu; składamy ręcznie.
- Zaliczone, gdy: 3 z 4 grup kończą utwór i proszą o następny, a przynajmniej połowa rodziców deklaruje, że dopłaciłaby za tę funkcję.

**P7. Czy moduł nawyku działa.**
- Test: 10 dzieci używa dzisiejszej aplikacji przez 6 tygodni; liczymy zapisane dni i rozmawiamy z rodzicami.
- Zaliczone, gdy: co najmniej 6 dzieci zapisuje ćwiczenia jeszcze w 5. i 6. tygodniu.

### Wykonalność

**W1. Dokładność oceny gry na prawdziwym instrumencie.** Trwa (prototyp „Zagraj i sprawdź”).
- Zaliczone, gdy: przy czystej grze co najmniej 95% nut ma poprawnie rozpoznaną wysokość, a błąd rytmu ma odchylenie do 10 ms i 95% nut mieści się w ±20 ms (progi rytmu z raportu o PWA).
- Blokada: zbieranie danych wymaga decyzji o serwerze (plan Blaze albo zapis bez niego).

**W2. Pomiary dźwięku na telefonach.**
- Test: protokół A–G z raportu o PWA na iPhonie i 2–3 tanich telefonach z Androidem, w tym podkład grający podczas nagrywania oraz dźwięk w opakowaniu Capacitor.
- Wynik: decyzja PWA / Capacitor / natywny moduł audio.

**W3. Nuty od pliku do pięciolinii.**
- Test: jeden utwór w .mxl, wyświetlony dla klarnetu B i instrumentu w C, z drugim głosem wygenerowanym regułami.
- Zaliczone, gdy: nauczyciel muzyki uznaje zapis i drugi głos za poprawne bez ręcznych poprawek w 4 z 5 prostych melodii.

**W4. Podkład z akordów.**
- Test: jeden utwór w 2 stylach, ze zmianą tempa i tonacji.
- Zaliczone, gdy: 4 z 5 dzieci woli grać z podkładem niż z samym metronomem.

**W5. Asystent z danych o grze.**
- Test: 20 podsumowań po ćwiczeniu wygenerowanych z danych prototypu, ocenionych przez nauczyciela.
- Zaliczone, gdy: nauczyciel uznaje co najmniej 18 z 20 za trafne i bezpieczne.

### Opłacalność i prawo

**O1. Konsultacja prawna:** konto rodzica i zgoda poniżej 16 lat, dane z mikrofonu, regulaminy sklepów dla aplikacji dla dzieci, AI wobec małoletnich.
**O2. Zapytania pisemne o repertuar:** ZAiKS i 1–2 wydawców o nuty w aplikacji; lista utworów z domeny publicznej na start.

## 6. Etapy i punkty decyzji

**Etap 0. Uzgodnienie kierunku (teraz).** Zatwierdzenie tego planu, decyzje z sekcji 7, potem PRD v2 i nowe ADR. Bez kodu.

**Etap 1. Dowód rdzenia.** P1, P2, P4, P7, W1, W2, O1.
- Punkt decyzji A: idziemy dalej, jeśli W1 jest zaliczony i zaliczony jest P2 albo P3. Jeśli rozpoznawanie nie działa albo nikt nie chce płacić, zmieniamy kierunek, a M1 zostaje darmowym, samodzielnym produktem.

**Etap 2. Fundamenty płatnego produktu.** M6 konta i rodzina, M7 płatności, opakowanie do sklepów według wyniku W2, M3 Mój postęp, pierwsza biblioteka nut (W3, O2).
- Punkt decyzji B: pierwsi płacący i utrzymanie po 30 dniach. Cel liczbowy ustalamy po etapie 1.

**Etap 3. Nauczyciel i treści.** P3, P5, W4; 2–3 kursy na zamówienie, podkłady.
- Punkt decyzji C: czy kanał nauczycielski przyprowadza uczniów taniej niż inne.

**Etap 4. Razem i mądrzej.** P6, W5; gra zespołowa „po kolei”, asystent po ćwiczeniu.

**Etap 5. Skala.** Otwarty marketplace, kolejne instrumenty, wyjście poza Polskę, ewentualnie natywny dźwięk i granie na żywo w jednym pokoju.

Kolejność etapów 3 i 4 może się odwrócić, jeśli P6 wypadnie lepiej niż P3.

## 7. Decyzje dla Piotra

1. **Dla kogo:** tylko dzieci 7–13 lat, czy rodzina (dziecko i grający dorosły)? Rynek pokazuje, że sam segment dzieci jest najtrudniejszy do monetyzacji.
2. **Projekt komercyjny:** potwierdzenie, że zmieniamy zapis PRD v1 „bez celu komercyjnego”.
3. **Prywatność:** zgoda na zmianę ADR 0001 (dane dziecka poza urządzeniem, konto rodzica).
4. **Instrumenty na start:** sam klarnet B czy od razu grupa dętych drewnianych?
5. **Serwer:** plan Blaze albo przeróbka zapisu danych. Bez tego W1 stoi.
6. **Kto prowadzi rozmowy i rekrutuje rodziny oraz nauczycieli** do P1–P7. Scenariusze, strony i analizę przygotuję, ale rozmów z ludźmi nie przeprowadzę.
7. **Budżet i czas na etap 1.**

## 8. Dokumenty do napisania po zatwierdzeniu

- PRD v2 w repo (`context/prd/prd-v2.md`), zastępujący Non-Goals z v1.
- ADR 0003: produkt komercyjny, płaci dorosły. ADR 0004: konta i dane poza urządzeniem. ADR 0005: Mój postęp zamiast rankingu. ADR 0006: format nut. ADR 0007: gra zespołowa nie na żywo.
- Karty spike'ów P1–P7, W1–W5 (pytanie, test, próg, werdykt).
- Scenariusze rozmów i treść strony do P2.
- Roadmapa v2 po punkcie decyzji A.
