# Grajek — master plan v0.2 (frajda z grania)

Wersja 0.2, 2026-12-06, poprawiona tego samego dnia po drugiej turze decyzji Piotra (sekcja 1, punkty 7–10). Status: szkic do zatwierdzenia przez Piotra. Zastępuje kierunek z `master-plan.md` (v0.1), który zostaje bez zmian jako zapis poprzedniej wersji. Nadal powstaje tylko specyfikacja: nic nie implementujemy ani nie wdrażamy.

Źródła: v0.1, `przeglad-master-planu-v0.1.md`, trzy raporty `research-*.md` oraz decyzje Piotra z rozmowy 2026-12-06.

Progi w spike'ach to propozycje. Trzeba je zatwierdzić przed startem spike'a, nie po wynikach. Żadna teza o popycie nie jest potwierdzona.

---

## 1. Decyzje Piotra

1. **Cel nadrzędny: frajda z grania na instrumencie.** Każda funkcja ma jej służyć. Ocena gry, nuty i tryby zespołowe są środkiem, nie celem.
2. **Miara sukcesu: przegrane minuty.** Ludzie mają chcieć grać z Grajkiem jak najwięcej.
3. **Wspólne granie w dwóch trybach:** razem w jednym pokoju (lokalnie, bez przesyłania dźwięku przez internet) oraz dogrywanie własnej ścieżki do nagrań innych.
4. **AI od pierwszego etapu, ale tylko jako raporty:** podsumowanie po graniu, migawki postępu, wskazówka, na czym się skupić. Bez czatu.
5. **Ponad szkołę:** improwizacja i granie dla przyjemności. Nie odtwarzanie programu szkoły muzycznej.
6. **Wymóg od początku: aplikacja super prosta, intuicyjna i angażująca.**
7. **Bez ograniczenia wieku.** Regulamin i prywatność załatwiamy, zamiast omijać je grupą 16+.
8. **Konta zakłada dorosły:** rodzic dodaje swoje dzieci i widzi ich wyniki, albo nauczyciel dodaje swoich uczniów. Nauczyciel dostaje dodatkowe narzędzie, w którym widzi postępy swoich uczniów. Na początku za darmo; o płatnej wersji decydujemy dopiero, gdy aplikacja udowodni wartość.
9. **Każdy instrument od razu.**
10. **Marketplace kursów zostaje w planie**, ale nie jako pierwszy priorytet.
11. **Rekrutacja do testów:** Piotr ma dojście do szkoły muzycznej i do profesjonalnych muzyków.

## 2. Co to zmienia względem v0.1

| Temat | v0.1 | v0.2 |
|---|---|---|
| Dla kogo | dzieci 7–13 lat, płaci rodzic | każdy, kto gra: dzieci, młodzież, dorośli hobbyści |
| Rdzeń | nawyk + ocena gry według nut | granie do podkładu, improwizacja, wspólne granie |
| Miara | zapisane dni ćwiczeń | minuty faktycznie zagrane i powroty w kolejnym tygodniu |
| Ocena gry | melodia i rytm względem wzorca | opis tego, co zagrano; wzorzec tylko tam, gdzie gracz go chce |
| AI | etap 4 | etap 1, raporty z liczb |
| Wspólne granie | etap 4 | etap 1 (test), etap 2 (budowa) |
| Kto płaci | rodzic (abonament rodzinny) | na razie nikt; monetyzacja po udowodnieniu wartości |
| Konta | rodzic, etap 2 | rodzic lub nauczyciel, etap 2; aplikacja działa też bez konta |
| Marketplace kursów | etap 5 | etap 4 |

## 3. Konta i prywatność

**Model.** Aplikacja działa bez konta, a dane o graniu zostają wtedy w telefonie. Konto zakłada dorosły:
- **Rodzic** dodaje dzieci, widzi ich minuty i migawki, może ich zachęcać.
- **Nauczyciel** dodaje uczniów i pracuje na własnej platformie (sekcja 5).
- Dziecko dołącza kodem od rodzica lub nauczyciela. Nie podaje e-maila i nie zakłada niczego samo.

**Co trzeba załatwić przed pierwszym testem, w którym dane dziecka trafiają na serwer** (to jest warunek, nie formalność na później):
- Konsultacja prawna (O1 z v0.1), z jednym pytaniem na pierwszym miejscu: **czy nauczyciel może dodać ucznia bez zgody rodzica.** Poniżej 16 lat zgodę na przetwarzanie danych daje rodzic, nie nauczyciel. Możliwe wyjście: nauczyciel zaprasza, rodzic zatwierdza; albo szkoła jest administratorem danych na podstawie umowy. To musi rozstrzygnąć prawnik.
- Regulamin i polityka prywatności.
- Mapa danych dla czterech celów: lokalny opis grania, raport pisany przez model, nagranie do dogrywania, widok rodzica i nauczyciela. Dla każdego: co wychodzi z urządzenia, do kogo, na jak długo, jak to usunąć.

**Zasady, które zmniejszają ryzyko od początku:**
- Do modelu trafiają tylko liczby z sesji, bez imienia i bez nagrania.
- Zespoły i klasy są zamknięte, zakładane przez dorosłego, bez publicznych profili i bez wiadomości między dziećmi.
- Nagrania dzieci nie są publikowane; widzą je tylko członkowie zespołu, rodzic i nauczyciel.
- Rodzic i nauczyciel widzą wyniki po to, żeby wspierać. Aplikacja nie pokazuje dziecku porównań z innymi uczniami.

## 4. Aplikacja gracza

Jeden ekran startowy, trzy wejścia, od otwarcia aplikacji do pierwszego dźwięku z podkładem najwyżej kilkanaście sekund, bez rejestracji i bez konfiguracji.

1. **Graj.** Podkład z akordów w wybranym stylu, z regulacją tempa i tonacji pod instrument. Aplikacja podpowiada dźwięki, które pasują do aktualnego akordu, zapisane już dla instrumentu gracza. Do tego zabawa „zagraj odpowiedź”: aplikacja gra krótką frazę, gracz odpowiada po swojemu.
2. **Dograj się.** Nagraj swoją ścieżkę do podkładu albo do ścieżki kolegi lub nauczyciela i posłuchaj całości.
3. **Razem.** Kilka osób w jednym pokoju: wspólne tempo, wspólny start, te same akordy na każdym telefonie. Dźwięk idzie powietrzem.

Po każdym graniu **migawka**: ile minut zagrano, w jakim tempie, jakich dźwięków i jakiej skali gracz używał, co się zmieniło od ostatniego razu, jedna propozycja na następny raz. Raz w tygodniu krótki **raport postępu**.

Zasady:
- W improwizacji nie ma błędnych nut. Raport opisuje i proponuje, nie wystawia oceny.
- Tryb „sprawdź nuty” (dzisiejszy prototyp) zostaje jako opcja dla tych, którzy chcą zagrać konkretną melodię.
- Bez rankingów między graczami; porównanie tylko z samym sobą.
- Każda nowa funkcja musi zmieścić się w trzech wejściach. Jeśli wymaga czwartego albo ekranu ustawień przed graniem, nie wchodzi do etapu 1.

**Z Grajkiem można ćwiczyć na każdym instrumencie.**
- Granie do podkładu, podpowiedzi dźwięków, nagrywanie, dogrywanie, tryb „Razem” i liczenie zagranych minut działają dla każdego instrumentu od pierwszego dnia.
- Jedyna różnica dotyczy szczegółowości migawki. Gdy instrument gra jeden dźwięk naraz (dęte, smyczkowe, śpiew, melodia na gitarze lub pianinie), migawka opisuje też, jakie dźwięki zagrano. Przy akordach (pianino, gitara) na początku pokazuje minuty i tempo, bo rozpoznawanie kilku dźwięków naraz jest dziś zawodne na telefonach.
- Dokładność opisu dźwięków sprawdzamy na nagraniach kolejnych instrumentów (spike T2). To nie blokuje nikomu grania.

## 5. Narzędzie dla nauczyciela (na początku darmowe)

Dodatek do aplikacji: osobny widok w przeglądarce, nie kolejne ekrany w aplikacji gracza. Główna funkcja to podgląd postępów uczniów; reszta listy to możliwe rozszerzenia. Płatną wersję rozważamy dopiero po udowodnieniu wartości aplikacji.

- Klasa i zespoły: dodawanie uczniów kodem, grupy do wspólnego grania.
- Zadawanie: utwór lub podkład z tempem i tonacją na dany tydzień.
- **Nagranie nauczyciela jako ścieżka do dogrywania:** nauczyciel nagrywa akompaniament albo drugi głos, uczeń gra do niego w domu. To łączy platformę z trybem „Dograj się”.
- Podgląd: zagrane minuty i migawki uczniów, bez rankingu klasy.
- Własne materiały nauczyciela: nuty i podkłady dla swoich uczniów. To naturalny wstęp do marketplace'u.

Uwagi z researchu na moment, gdy wróci temat płatności:
- Ceny w tym kanale są niskie: ok. 16 USD miesięcznie za nauczyciela (Practice Space), ok. 14 USD rocznie za ucznia (MakeMusic).
- Tonara, lider tego kanału, zamknęła się w 2023 mimo 9,75 mln USD finansowania. Kanał utrzyma mały, tani zespół, nie firmę z dużym kosztem stałym.
- Szkoły publiczne kupują wolno. Szybszym płatnikiem jest nauczyciel prywatny, szkoła niepubliczna albo orkiestra.

Napięcie do pilnowania: platforma dla nauczycieli ciągnie produkt w stronę szkoły, a cel to granie „ponad szkołę”. Zasada: nauczyciel dostaje narzędzia, ale aplikacja gracza zostaje zabawą i nie zamienia się w dziennik zadań.

## 6. Dlaczego to może być unikalne (hipoteza)

- tonestro ocenia grę według nut, w stylu lekcji. iReal Pro daje podkłady z akordów, ale nie słucha gracza. BandLab i Smule dogrywają ścieżki, ale bez podpowiedzi dla instrumentu i bez raportu. Practice Space daje nauczycielowi dziennik, ale bez grania.
- Grajek łączy cztery rzeczy: podkład, który się dopasowuje, aplikację, która słucha i opisuje granie, granie z innymi oraz nauczyciela lub rodzica, który to widzi i dokłada własne ścieżki.
- Dodatkowe korzyści: podkłady z akordów zmniejszają problem praw do repertuaru (status prawny samych pochodów akordów w Polsce wymaga potwierdzenia), a opis improwizacji jest mniej wrażliwy na pojedyncze błędy rozpoznawania niż ocena nuta po nucie.

## 7. Miary

- **Główna: minuty faktycznie zagrane na osobę tygodniowo.** Liczone z mikrofonu (czas, gdy słychać instrument), nie wpisywane ręcznie i nie czas otwartej aplikacji.
- **Kontrolna: ilu graczy wraca w drugim i czwartym tygodniu.** Same minuty może zawyżać kilku zapaleńców.
- **Dla wspólnego grania:** ile ścieżek zostało dogranych do cudzego nagrania i ile grup prosi o kolejny utwór.
- **Dla narzędzia nauczyciela:** ilu nauczycieli zagląda do niego co tydzień i czy ich uczniowie grają więcej.

## 8. Spike'i

Rekrutacja: uczniowie i nauczyciele ze szkoły muzycznej oraz profesjonalni muzycy, przez Piotra.

**F1. Granie do podkładu.**
- Pytanie: czy ludzie grają z podkładem i podpowiedzią dźwięków więcej niż bez Grajka?
- Test: 10–15 osób (uczniowie i dorośli), 2 tygodnie, prototyp z jednym utworem w 2–3 stylach. Dane zostają w telefonie.
- Zaliczone, gdy: co najmniej 60% osób gra w drugim tygodniu i mediana to co najmniej 30 zagranych minut tygodniowo.

**F2. Migawka po graniu.**
- Pytanie: czy raport zwiększa chęć do kolejnego grania i czy model językowy daje coś ponad reguły?
- Test: trzy wersje na zmianę: bez raportu, raport z reguł (liczony w telefonie), raport napisany przez model.
- Zaliczone, gdy: wersja z raportem daje więcej ponownych prób niż wersja bez. Jeśli reguły dorównują modelowi, model pomijamy.

**F3. Dogrywanie.**
- Test: 4 grupy po 2–4 osoby nagrywają ścieżki do wspólnego podkładu; w tym co najmniej jedna grupa dogrywa się do ścieżki nagranej przez zawodowego muzyka. Składanie może być ręczne.
- Zaliczone, gdy: 3 z 4 grup kończą nagranie i proszą o następne.

**F4. Razem w pokoju.**
- Pytanie: czy telefony utrzymują wspólne tempo i czy aplikacja rozpoznaje własny instrument, gdy słyszy też sąsiadów?
- Test: 2–3 instrumenty w jednej sali szkoły, w tym próba z samym wspólnym tempem i akordami, bez słuchania.
- Wynik: decyzja, czy tryb „Razem” ma w ogóle słuchać, czy tylko prowadzić.

**N1. Narzędzie dla nauczyciela.**
- Pytanie: czy podgląd postępów uczniów przydaje się nauczycielowi w pracy?
- Test: 5 nauczycieli przez 4 tygodnie, za darmo; zestawienie postępów może iść ręcznie raz w tygodniu, bez budowania narzędzia.
- Zaliczone, gdy: 3 z 5 nauczycieli korzysta z zestawienia co tydzień i potrafi wskazać, co dzięki niemu zmienili na lekcji.

**N2. Widok rodzica.**
- Test: rodzice uczestników F1 dostają cotygodniowe zestawienie (ręcznie).
- Zaliczone, gdy: co najmniej połowa rodziców otwiera je w trzecim tygodniu i nie widać, żeby dzieci grały pod presją (rozmowa na koniec).

**T1. Podkład i mikrofon jednocześnie.** Najważniejsze ryzyko techniczne tego kierunku.
- Test: testy D i E z raportu o PWA (podkład z głośnika i ze słuchawek przewodowych podczas słuchania; głośność podkładu na iPhonie przy włączonym mikrofonie), na iPhonie i 2–3 telefonach z Androidem.
- Wynik: PWA wystarcza / potrzebne opakowanie Capacitor / potrzebny natywny moduł dźwięku. Słuchawki Bluetooth z góry traktujemy jako niewspierane dla słuchania.

**T2. Rozpoznawanie dźwięków w swobodnej grze, instrument po instrumencie.** Następca W1.
- Test: nagrania zawodowych muzyków na każdym instrumencie z listy startowej, z niezależnie oznaczonymi dźwiękami, w tym staccato, legato i powtórzenia tej samej nuty. Dorośli muzycy wystarczą; dzieci nie są do tego potrzebne.
- Zaliczone dla danego instrumentu, gdy: muzyk uznaje opis sesji (użyte dźwięki, zakres, tempo) za prawdziwy w 9 z 10 sesji.

**O1. Konsultacja prawna i dokumenty** (sekcja 3). Przed pierwszym testem z danymi dzieci na serwerze, czyli przed F2 w wersji z modelem u dzieci, F3 z nagraniami w chmurze, N1 i N2.

## 9. Etapy

**Etap 0. Uzgodnienie (teraz).** Zatwierdzenie tego planu. Potem PRD v2 i nowe ADR.

**Etap 1. Frajda solo i dowód wspólnego grania.** F1, F2, F3, F4, T1, T2, równolegle O1. Aplikacja bez kont. N1 i N2 prowadzone ręcznie, po O1.
- Punkt decyzji A: idziemy dalej, jeśli F1 jest zaliczony i zaliczony jest F3 albo F4. Jeśli ludzie nie grają więcej, zmieniamy rdzeń, zanim cokolwiek dobudujemy.

**Etap 2. Konta i narzędzie nauczyciela.** Konta rodzica i nauczyciela, dołączanie kodem, wspólna biblioteka nagrań, zespoły, darmowe narzędzie nauczyciela (jeśli N1 zaliczony), więcej utworów i stylów.
- Punkt decyzji B: czy wartość jest udowodniona, czyli czy gracze wracają i grają coraz więcej minut, a uczniowie z nauczycielem więcej niż bez. Dopiero po tym wybieramy, za co i od kogo brać pieniądze.

**Etap 3. Sklepy i monetyzacja.** Opakowanie do sklepów według wyniku T1, pierwsza płatna oferta (wybrana po punkcie B: nauczyciel, rodzina albo zespół), biblioteka nut z transpozycją i drugim głosem (W3 z v0.1).

**Etap 4. Marketplace i skala.** Muzycy i nauczyciele sprzedają własne kursy, podkłady i ścieżki do dogrywania. Start od 2–3 kursów zrobionych na zamówienie z muzykami, do których Piotr ma dojście, bo marketplace bez publiczności nie przyciągnie twórców. Potem wyjście poza Polskę.

## 10. Otwarte decyzje

1. **Kolejność instrumentów w T2.** Grać można na każdym; pytanie tylko, dla których najpierw sprawdzamy dokładność opisu dźwięków. Proponuję te, na których grają dostępni muzycy i uczniowie.
2. **Zmiana PRD v1 i ADR 0001:** dźwięk z mikrofonu, konta i dane poza urządzeniem przestają być wykluczone.
3. **Monetyzacja:** odłożona do punktu decyzji B.
4. **Prawnik do O1** i termin; bez tego stoją N1, N2 i wszystko z danymi dzieci na serwerze.
5. **Dostawca modelu do raportów.** Warunki Gemini API wykluczają aplikacje, z których mogą korzystać osoby poniżej 18 lat; Anthropic i OpenAI dopuszczają je przy zabezpieczeniach.

## 11. Dokumenty do napisania po zatwierdzeniu

- PRD v2 w repo (`context/prd/prd-v2.md`).
- ADR: frajda i zagrane minuty jako miara; konta zakładane przez dorosłego i dane poza urządzeniem; raporty AI z liczb bez czatu; wspólne granie nie na żywo przez internet; format nut.
- Karty spike'ów F1–F4, N1, N2, T1, T2, O1 (pytanie, test, próg, właściciel, limit czasu, decyzja po porażce).
- Lista pytań do prawnika (O1).
