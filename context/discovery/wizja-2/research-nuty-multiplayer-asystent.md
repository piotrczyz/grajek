# Grajek, wizja 2: nuty, multiplayer i asystent AI. Raport z researchu

Data: 2026-12-06. Wszystkie źródła były otwierane lub wyszukiwane tego dnia; lista z adresami jest na końcu.

Jak czytać ten raport:

- **Fakt** to stwierdzenie ze źródła. Numer w nawiasie kwadratowym prowadzi do adresu na liście źródeł.
- **Interpretacja** to mój wniosek. Nie ma za nim źródła, więc trzeba go traktować jak opinię.
- **(?)** oznacza rzecz niezweryfikowaną: źródło jest słabe, wtórne albo go nie znalazłem.
- Część źródeł znam tylko z fragmentu pokazanego przez wyszukiwarkę, bez przeczytania całej strony. Na liście źródeł są one opisane jako „fragment z wyszukiwarki”.
- Nie jestem prawnikiem. Części o prawie autorskim, RODO i AI Act to rozpoznanie, a nie porada prawna.

## Najkrótsze podsumowanie

1. **Nuty.** Trzymać utwory w MusicXML (skompresowany .mxl), w brzmieniu rzeczywistym, z zapisaną transpozycją instrumentu. Do transpozycji i analizy użyć tonal.js w aplikacji, a music21 w narzędziach autorskich poza aplikacją. Drugi głos generować regułami i zatwierdzać ręcznie przed publikacją.
2. **Multiplayer.** Granie razem na żywo przez internet na telefonach nie zmieści się w wymaganym opóźnieniu. Uczciwa wersja pierwsza to nagrywanie partii po kolei do wspólnego podkładu oraz tryb „w jednym pokoju”.
3. **Asystent.** Najmniejsza wartościowa wersja to krótka wiadomość po ćwiczeniu, zbudowana z danych o grze, bez otwartego czatu, z wglądem rodzica. Koszt modelu językowego jest wtedy pomijalny (poniżej 1 centa do około 11 centów na aktywnego gracza miesięcznie, zależnie od modelu).

---

## Część A. Nuty

### A1. Porównanie formatów

Fakty:

- **MusicXML.** Wersja 4.0 wyszła w czerwcu 2021 jako raport grupy W3C Music Notation Community Group. [1] Specyfikacja jest publikowana na zasadach W3C Community Final Specification Agreement. [2] Trwają prace nad wersją 4.1, kamień milowy był 3 grudnia 2026 ukończony w 84%. [3]
- **MusicXML a instrumenty transponujące.** Format ma element `<transpose>`, który mówi, ile trzeba dodać do dźwięku zapisanego, żeby dostać dźwięk brzmiący. Składa się z pól `diatonic`, `chromatic` (wymagane) i `octave-change`. [4]
- **Rozmiar.** Zwykły plik MusicXML jest duży. Skompresowany .mxl (archiwum zip) ma według specyfikacji rozmiar zbliżony do odpowiadającego mu pliku MIDI. [5]
- **MNX.** To następca MusicXML oparty na JSON, rozwijany przez tę samą grupę. Specyfikacja sama mówi, że jest to praca w toku bez stabilnego standardu do wdrażania. [6]
- **MEI.** Format XML tworzony przez środowisko naukowe (muzykologia, biblioteki), licencja Educational Community License 2.0. [7] Aktualne wytyczne to wersja 5.1 ze stycznia 2025. [8]
- **ABC.** Notacja tekstowa, pierwotnie dla melodii ludowych. [9] Standard 2.1 pochodzi z grudnia 2011. [10] Transpozycja jest w standardzie opisana dopiero w propozycji rozszerzenia (trzynasta wersja robocza). [11]
- **LilyPond.** Program do składu nut z własnym językiem tekstowym, licencja GNU GPL. [12]
- **MIDI.** Zapisuje zdarzenia (która nuta, kiedy, jak długo), a nie notację: nie ma kluczy, łuków ani belek. [13] Tonację zapisuje meta-zdarzeniem, które rozróżnia 15 znaków przykluczowych w dur i moll. [14]
- **Humdrum/kern.** Format analityczny w kolumnach tekstu; każda kolumna to jeden głos, każdy wiersz to jedna chwila. [9] Ma narzędzie `trans`, które transponuje z zachowaniem poprawnej pisowni interwałów. [15]

Narzędzia w JavaScript/TypeScript (fakty):

- **VexFlow** (już używany w prototypie): licencja MIT, wersja 5.11.0. [16] To biblioteka do rysowania; sama nie przechowuje ani nie transponuje utworów (interpretacja na podstawie opisu biblioteki).
- **OpenSheetMusicDisplay (OSMD)**: rysuje MusicXML w przeglądarce, licencja BSD-3, zbudowany na VexFlow. [17] Wtyczka do transpozycji była w chwili ogłoszenia dostępna tylko dla sponsorów projektu na GitHubie. [18] Obecny status tej wtyczki: (?).
- **Verovio**: licencja LGPL v3. [19] Czyta MEI, MusicXML (także skompresowany), Humdrum, ABC i Plaine & Easie. [9] Ma wbudowaną transpozycję o interwał albo do zadanej tonacji; przy transpozycji o liczbę półtonów sam dobiera tonację z najmniejszą liczbą znaków. [20]
- **abcjs**: rysuje i odtwarza ABC, licencja typu MIT. [21] Funkcja `strTranspose` transponuje tekst ABC o zadaną liczbę półtonów. [22]
- **alphaTab**: licencja MPL-2.0, czyta Guitar Pro, MusicXML, Capella i własny alphaTex. [23] Dokumentacja ocenia obsługę MusicXML jako dojrzałą, ale zaznacza, że format jest złożony i pozwala zapisać to samo na wiele sposobów. [24]

Tabela zbiorcza (kolumny „ocena” to interpretacja):

| Format | Co zapisuje | Rozmiar | Narzędzia JS/TS | Transpozycja | Licencja | Ocena dla Grajka |
| --- | --- | --- | --- | --- | --- | --- |
| MusicXML / .mxl | pełną notację, w tym transpozycję instrumentu | duży, po kompresji mały | OSMD, Verovio, alphaTab | dobra, pola na instrument transponujący | W3C FSA | najlepszy wybór na format przechowywania |
| MNX | notację w JSON | brak danych | prawie brak (?) | brak danych | W3C (?) | za wcześnie, obserwować |
| MEI | notację plus opis naukowy | duży | Verovio | przez Verovio | ECL 2.0 | więcej, niż potrzeba |
| ABC | melodię, akordy, tekst | bardzo mały | abcjs, Verovio | prosta w abcjs, w standardzie niepełna | standard otwarty (?) | dobry do szybkiego wprowadzania prostych melodii |
| LilyPond | pełną notację | mały | brak w przeglądarce (?) | polecenie w programie (?) | GPL (program) | tylko jako źródło do importu |
| MIDI | zdarzenia dźwiękowe | bardzo mały | wiele | przesunięcie wysokości, bez poprawnej pisowni nut | specyfikacja otwarta (?) | tylko do odtwarzania i podkładów |
| Humdrum/kern | notację do analizy | mały | Verovio | narzędzie `trans` | (?) | niepotrzebny |

Interpretacja:

- Zapis w brzmieniu rzeczywistym plus pole `<transpose>` daje jedną wersję utworu dla wszystkich instrumentów. Partię dla klarnetu B wylicza się wtedy przy wyświetlaniu. Klarnet B brzmi o sekundę wielką niżej, niż ma zapisane (wiedza ogólna, bez źródła).
- MIDI nie nadaje się na format źródłowy, bo gubi pisownię nut (Fis czy Ges), a ta jest potrzebna i do transpozycji, i do poprawnego drugiego głosu.
- W bazie warto trzymać obok pliku .mxl mały „wyciąg” w JSON: tonacja, metrum, lista nut z wysokością i czasem. Ocena gry i generowanie drugiego głosu pracują wtedy na wyciągu, a nie na XML.

### A2. Biblioteki do transpozycji, analizy i importu

Fakty:

- **tonal.js**: biblioteka teorii muzyki dla JavaScript, licencja MIT. [25] Liczy interwały i transpozycje; jej dokumentacja pokazuje przykład „Scale harmonizer”, który dodaje do melodii głosy w tercjach, sekstach lub decymach trzymających się skali. [26]
- **music21**: zestaw narzędzi w Pythonie do analizy muzyki, licencja BSD 3-clause. [27] Ma moduł realizacji basu cyfrowanego, który generuje poprawne układy głosów według reguł. [28]
- **Verovio**: transpozycja opisana wyżej. [20]

Rozpoznawanie nut ze zdjęcia lub PDF (OMR, ang. optical music recognition), fakty:

- **Audiveris**: licencja AGPL v3. Autorzy piszą wprost, że stuprocentowa rozpoznawalność jest w wielu przypadkach nieosiągalna i dlatego program ma edytor do poprawek. [29]
- **oemer**: licencja MIT, działa na zdjęciach z telefonu i przekrzywionych; autorzy zastrzegają, że raczej nie poradzi sobie z nutami pisanymi ręcznie. [30]
- **homr**: ulepszona kontynuacja oemera, licencja AGPL-3.0, zamienia zdjęcia i PDF na MusicXML; nie czyta części symboli. [31]
- **Pomiar dokładności.** Jedyny świeży, powtarzalny pomiar, jaki znalazłem, opublikował dostawca komercyjnego skanera Sheetly, więc jest stroną zainteresowaną. Według niego Audiveris 5.11.0 uzyskał 88,43% na czystych wydrukach, 50,43% na symulowanych zdjęciach z telefonu i 57,6% na prawdziwych skanach. Miara jest surowa: nuta liczy się tylko wtedy, gdy zgadza się wysokość, początek i długość. Własny produkt dostawca ocenia na 97,37%, 97,34% i 92,3%. [32]
- **Badania.** Model Sheet Music Transformer podaje kilkuprocentowe stopy błędów na syntetycznym zbiorze nut fortepianowych. [33]
- **Usługi komercyjne.** Soundslice skanuje PDF i zdjęcia; konto bezpłatne ma 2 próbne skany miesięcznie, plan Plus 100 stron miesięcznie. [34] Publicznego API do tego skanera nie znalazłem (?).

Interpretacja:

- Realnie: czysty wydruk prostej melodii jednogłosowej da się rozpoznać w większości dobrze, zdjęcie z telefonu wyraźnie gorzej. Każdy import wymaga więc ekranu poprawek i odsłuchu przed zapisaniem.
- Licencja AGPL (Audiveris, homr) wymaga udostępnienia kodu usługi sieciowej, która z niego korzysta. Bezpieczniej uruchamiać taki silnik jako oddzielne narzędzie redakcyjne, a nie część aplikacji. To wymaga potwierdzenia przez prawnika (?).
- W wersji pierwszej import ze zdjęcia przez ucznia nie jest potrzebny. Bibliotekę lepiej zbudować redakcyjnie (patrz A4).

### A3. Automatyczny drugi głos

Fakty:

- **Reguły.** Dodawanie głosu w tercjach lub sekstach w obrębie skali jest proste do zaprogramowania; gotowy przykład jest w dokumentacji tonal.js. [26]
- **music21** potrafi generować układy głosów według reguł prowadzenia głosów (moduł basu cyfrowanego). [28]
- **DeepBach** (2017) to model uczony na chorałach Bacha; generuje czterogłosowe chorały i pozwala narzucić ograniczenia, na przykład zadaną melodię. [35]
- **Coconet** (Google Magenta) uczy się uzupełniać brakujące głosy u Bacha i stał za interaktywnym Bach Doodle. [36] Zbiór danych z tej zabawy liczy 21,6 mln harmonizacji. [37]
- **Modele językowe (LLM).** Badanie czterech modeli z 2024 roku wykazało słabe wyniki w wieloetapowym rozumowaniu muzycznym na poziomie całego utworu i to, że modele często nie korzystają z wiedzy muzycznej, którą mają. [38] Nowszego badania dla aktualnych modeli nie sprawdziłem (?).

Interpretacja:

- DeepBach i Coconet piszą w stylu chorału Bacha. Dla dziecięcej piosenki na dwa klarnety to zły styl i zbyt trudne partie. Wymagają też własnego serwera z modelem.
- Dla prostych melodii najlepiej sprawdzi się podejście regułowe w trzech krokach:
  1. Ustalić akordy: wpisane ręcznie przy utworze albo wyliczone automatycznie i zatwierdzone.
  2. Na mocnych częściach taktu dobrać dźwięk akordu położony tercję lub sekstę pod melodią; na słabych prowadzić głos równolegle w skali.
  3. Sprawdzić reguły: brak równoległych kwint i oktaw, brak krzyżowania głosów, skala instrumentu, zakończenie na dźwięku akordu.
- LLM może służyć jako pomocnik redaktora (propozycja akordów), ale nie jako generator działający bez kontroli. Ryzyko: wynik wygląda poprawnie, a zawiera błędy rytmiczne lub dźwięki spoza tonacji.
- Każdy drugi głos powinien przejść automatyczną walidację i odsłuch człowieka, zanim trafi do dzieci. Błędny głos uczy złych nawyków słuchowych.

### A4. Prawo autorskie

Fakty:

- W Polsce autorskie prawa majątkowe wygasają po 70 latach od śmierci twórcy, a przy nieznanym twórcy po 70 latach od pierwszego rozpowszechnienia. Lata liczy się od roku następnego po zdarzeniu. [39] [40]
- Opracowanie (aranżacja) to utwór zależny. Jeśli utwór pierwotny jest w domenie publicznej, zgoda na rozpowszechnienie opracowania nie jest potrzebna. [39]
- Według ZAiKS opracowania muzyki folkowej najczęściej dotyczą utworów z domeny publicznej, ale samo nowe opracowanie jest chronione i może być rejestrowane. [41]
- **IMSLP** zastrzega, że nie gwarantuje poprawności informacji prawnych; serwery ma m.in. w Kanadzie, a wydania krytyczne dopuszcza dopiero po 25 latach od publikacji. [42]
- **Mutopia** ma 2124 utwory w domenie publicznej lub na licencjach Creative Commons, w PDF, MIDI i plikach LilyPond. [43]
- **OpenScore Lieder** jest na licencji CC0 (zrzeczenie się praw), w formacie MuseScore z możliwością masowej konwersji do .mxl. [44] Katalog liczy 1462 pieśni 127 kompozytorów. [45]
- **Project Kolberg** udostępnia melodie ludowe zebrane przez Oskara Kolberga w formatach abc, midi, mp3 i pdf, według opisu „bez ograniczeń”. [46] Kolberg zmarł w 1890 roku. [47]
- **Polona** (Biblioteka Narodowa) ma zbiory oznaczone jako domena publiczna, na przykład „Mały śpiewnik dla dzieci” z 1899 roku. [48]
- Prawa do publikowania zapisu nutowego (ang. print rights) nie są objęte licencją zbiorową; uzgadnia się je z wydawcą utworu. [49] To źródło opisuje praktykę amerykańską i jest wtórne.
- ZAiKS udziela licencji i ma kalkulator opłat. [50] Czy obejmuje to wyświetlanie nut w aplikacji i jaka jest stawka: nie ustaliłem (?). Trzeba zapytać ZAiKS i wydawców na piśmie.
- **Konkurenci.** Yousician tłumaczy brak piosenek umowami licencyjnymi z wydawcami, różnymi w poszczególnych krajach. [51] W lipcu 2026 oficjalne konto Yousician informowało o nieudanych negocjacjach odnowienia licencji z Sony Music. [52] Simply podpisało w lipcu 2026 umowę z Oxford University Press na nuty w Simply Piano. [53] iReal Pro nie zawiera melodii ani tekstów właśnie z powodu praw autorskich i licencji wydawców; ma tylko akordy, formę i podkład. [54]

Interpretacja:

- Popularne piosenki oznaczają umowy z wydawcami kraj po kraju, a duzi gracze i tak tracą katalogi. Dla małego produktu to koszt i ryzyko nie na wersję pierwszą.
- Bezpieczny start: melodie ludowe i dziecięce z domeny publicznej (Kolberg, stare śpiewniki z Polony), klasyka z Mutopii i OpenScore oraz własne ćwiczenia i utwory zamówione z przeniesieniem praw.
- Pułapka: melodia ludowa jest wolna, ale współczesne opracowanie z konkretnego śpiewnika już nie. Trzeba brać melodię ze starego źródła i robić własne opracowanie.
- Pułapka druga: wiele „piosenek dziecięcych” ma znanych, niedawno zmarłych autorów i jest chronionych. Każdy utwór wymaga sprawdzenia autora muzyki i tekstu oraz daty śmierci.
- W bazie przy każdym utworze warto zapisać źródło, autora, rok śmierci i podstawę prawną. To tani nawyk, który bardzo ułatwia późniejszą kontrolę.

### A5. Podkłady muzyczne

Fakty:

- **Generowane z akordów.** iReal Pro tworzy podkład (fortepian, bas, perkusja) z siatki akordów w 50 stylach; zmiana stylu zmienia ten sam utwór na przykład w bossa novę. [55]
- **Nagrane fragmenty.** Band-in-a-Box ma RealTracks: nagrania muzyków, które podążają za wpisanymi akordami. [56]
- **Narzędzia w przeglądarce.** Tone.js to framework Web Audio na licencji MIT, z samplerem i wspólnym zegarem do planowania zdarzeń. [57] WebAudioFont odtwarza pełny zestaw instrumentów General MIDI z próbek; licencji nie potwierdziłem (?). [58]
- **Banki brzmień.** GeneralUser GS pozwala na użycie prywatne i komercyjne, także w projektach programistycznych. Autor zastrzega jednak, że nie zna pochodzenia wszystkich próbek. [59]
- **Dźwięk generowany przez AI.** Suno daje prawa do użytku komercyjnego utworom pobranym w czasie płatnej subskrypcji. [60] Warner Music zawarł ugodę z Suno. [61] Universal ogłosił pierwszą umowę licencyjną dotyczącą muzyki AI i zakończenie sporu. [62] Stable Audio dopuszcza użytek komercyjny, w tym osadzanie wygenerowanych ścieżek w aplikacjach i grach. [63] Stability podaje, że model uczono na nagraniach licencjonowanych z biblioteki AudioSparx i na nagraniach Creative Commons. [64]

Porównanie (interpretacja):

| Podejście | Jakość | Elastyczność (tempo, tonacja) | Prawa | Koszt |
| --- | --- | --- | --- | --- |
| Akordy + wzorce stylu + próbki (MIDI) | średnia, „syntetyczna” | pełna, w czasie rzeczywistym | czyste, jeśli bank brzmień ma jasną licencję | niski, jednorazowa praca |
| Nagrania muzyków | wysoka | mała: stałe tempo i tonacja | czyste przy umowie z wykonawcami | wysoki za każdy utwór |
| Dźwięk z generatora AI | zmienna | brak po wygenerowaniu | zależne od regulaminu, szybko się zmienia | niski za sztukę |

- Dla ucznia kluczowe jest zwalnianie tempa i zmiana tonacji pod instrument. To daje tylko pierwsze podejście, więc ono powinno być podstawą.
- Sam pochód akordów bez melodii jest powszechnie uważany za niechroniony, i tak działa iReal Pro, ale to wymaga potwierdzenia prawnego dla Polski (?).
- Bank brzmień trzeba wybrać z jednoznaczną licencją. Zastrzeżenie autora GeneralUser GS pokazuje, że „darmowy” nie znaczy „o pewnym pochodzeniu”.
- Generator AI nadaje się najwyżej do przygotowania kilku gotowych podkładów przez redakcję, po przeczytaniu aktualnego regulaminu. Nie nadaje się do generowania na żądanie dziecka.

---

## Część B. Multiplayer

### B1. Fizyka: dlaczego granie na żywo przez internet jest trudne

Fakty o progu opóźnienia:

- Przegląd badań (Rottondi, Chafe i in., 2016) podaje próg tolerancji opóźnienia w jedną stronę na 20–30 ms. Odpowiada to odległości 8–9 m między muzykami w sali. Do 20–25 ms muzycy utrzymują tempo; między 20–25 a 50–60 ms opóźnienie staje się wyraźne i gra zwalnia; powyżej 60 ms wykonanie jest mocno zaburzone. Autorzy zaznaczają, że próg zależy od umiejętności i stylu. [65]
- W eksperymencie z klaskaniem w parach (opóźnienia 3–78 ms) przy dłuższych opóźnieniach tempo coraz mocniej zwalniało, a rytm się rozpadał. [66]
- FarPlay opisuje to obrazowo: dźwięk w powietrzu pokonuje około 1 stopy na milisekundę, a muzycy zaczynają zauważać opóźnienie powyżej 20 ms w jedną stronę. [67]

Fakty o tym, co osiągają i czego wymagają istniejące narzędzia:

| Narzędzie | Co osiąga | Czego wymaga |
| --- | --- | --- |
| JackTrip | większość użytkowników poniżej 40 ms w jedną stronę na domowym łączu [68] | kabel ethernet, dobry interfejs audio, najlepiej światłowód [68] |
| Jamulus | gra możliwa do około 50 ms łącznego opóźnienia, niektórzy do 70 ms [69] | internet po kablu z wyłączonym Wi-Fi, słuchawki przewodowe, porządna karta dźwiękowa [70] |
| FarPlay | poniżej 20 ms w promieniu 1600 km, poniżej 40 ms przy 4800 km, przy dobrej sieci [67] | komputer; telefony i tablety nie są obsługiwane; zalecany ethernet [71], słuchawki przewodowe [72] |
| JamKazam | brak liczby w sprawdzonym źródle | interfejs audio i ethernet; producent pisze, że nie należy używać Wi-Fi [73] |
| Elk LIVE (dawniej Aloha) | do pięciu muzyków w promieniu około 1000 km [74] | własne urządzenie Elk Bridge podłączone kablem do routera, łącze 10 Mb/s, ping poniżej 10 ms [75] |
| SonoBus | brak liczby w sprawdzonym źródle | działa także na iOS i Androidzie [76]; nie ma tłumienia echa, więc potrzebne są słuchawki [77] |

- Aloha w 2020 roku zapowiadała działanie „docelowo” także w sieciach 5G; prezes firmy mówił, że sam komputer dodaje 15 ms po każdej stronie, a muzycy potrzebują łącznie 20 ms lub mniej. [78] Czy wersja na 5G trafiła do zwykłych użytkowników: (?).

Fakty o telefonach:

- Jamulus: nawet szybkie Wi-Fi jest zwykle zbyt niestabilne, a słuchawki i mikrofony Bluetooth dodają zwykle około 50 ms lub więcej. [69]
- Android: wymóg zgodności mówi o opóźnieniu „tam i z powrotem” w samym urządzeniu do 20 ms, a dokumentacja dodaje, że muzycy zwykle potrzebują 10 ms. Aplikacja nie ma sposobu, żeby w trakcie działania sprawdzić opóźnienie audio urządzenia. [79]

Interpretacja (budżet opóźnienia):

- Do dyspozycji jest około 25 ms w jedną stronę. Składają się na nie: wejście i wyjście audio w obu urządzeniach, kodowanie, bufor wyrównujący nierówne dochodzenie pakietów oraz sama sieć.
- Słuchawki Bluetooth zużywają cały budżet same (około 50 ms i więcej).
- Wi-Fi i sieć komórkowa mają zmienne opóźnienie. Wymusza to większy bufor, czyli kolejne dziesiątki milisekund. Konkretnych pomiarów dla polskich sieci LTE/5G nie zweryfikowałem (?).
- Narzędzia, które działają, robią to na komputerze, po kablu, z interfejsem audio i słuchawkami przewodowymi. Grupa docelowa Grajka (dzieci z telefonem i słuchawkami bezprzewodowymi) nie spełnia żadnego z tych warunków.
- Wniosek: synchronicznej gry zespołowej przez internet na telefonach nie da się uczciwie obiecać. W przeglądarce (PWA) jest jeszcze trudniej niż w aplikacji natywnej (?).

### B2. Co działa na telefonach

Fakty:

- **Nagrywanie warstwami.** BandLab deklaruje ponad 100 mln użytkowników; Apple wskazało go jako finalistę nagrody dla aplikacji roku 2025 na iPhone'a, za nagrywanie i miksowanie ze społecznością. [80] Według słabego, wtórnego źródła BandLab wycofał współpracę w czasie rzeczywistym m.in. z powodu opóźnień (?). [81]
- **Acapella** to aplikacja do nagrań wielościeżkowych z funkcją współpracy („Sing & Collab”), około 25 tys. ocen w App Store. [82]
- **Smule**: jedna osoba nagrywa swoją partię i zostawia zaproszenie, inni dogrywają swoje głosy później. [83]
- **Soundtrap**: studio w przeglądarce z wersją dla szkół. [84] Spotify kupił je w 2017 i odsprzedał założycielom w 2023. [85]
- **Tonic**: wirtualny pokój do ćwiczenia, w którym inni słuchają i komentują; to wspólna obecność, a nie gra w synchronie. [86]

Interpretacja, cztery wzorce możliwe dla Grajka:

1. **Nagrywanie po kolei do wspólnego podkładu.** Każdy gra swoją partię w słuchawkach do tego samego metronomu lub podkładu, aplikacja składa nagrania. Opóźnienie sieci nie ma znaczenia; trzeba tylko raz zmierzyć opóźnienie urządzenia i wyrównać ścieżki.
2. **Granie z nagraną partią kolegi.** Uczeń gra pierwszy głos, a słyszy drugi głos nagrany wcześniej przez kolegę lub nauczyciela. Łączy się to wprost z drugim głosem z części A3.
3. **Wyzwania na zmianę.** Ten sam fragment, każdy gra osobno, porównanie wyników lub wspólny cel zespołu.
4. **Tryb „w jednym pokoju”.** Dzieci siedzą razem (próba, lekcja), każdy telefon słucha swojego instrumentu i ocenia swoją partię, a wspólne tempo daje jeden telefon lub nauczyciel. Dźwięk biegnie powietrzem, więc opóźnienia sieci nie ma. Trudność: mikrofon słyszy też sąsiadów, co pogarsza ocenę. Trzeba to sprawdzić doświadczalnie. Produktu, który robi dokładnie to dla dzieci, nie znalazłem (?).

### B3. Rekomendacja: co „zespół gra razem” może uczciwie znaczyć w wersji pierwszej

Interpretacja:

- **Nazwa i obietnica:** „Nagrajcie utwór razem”, a nie „grajcie razem na żywo”. Obietnica gry na żywo skończy się zwrotami i złymi opiniami.
- **Zakres wersji pierwszej:**
  1. Zespół (2–5 osób) wybiera utwór z partiami na swoje instrumenty; transpozycję zapewnia format z części A.
  2. Każdy nagrywa swoją partię do wspólnego podkładu, w dowolnym czasie.
  3. Aplikacja wyrównuje i miksuje ścieżki, pokazuje wynik każdej partii i całego zespołu.
  4. Gotowe nagranie można odsłuchać i pokazać rodzicom.
- **Tryb „w jednym pokoju”** jako drugi krok, po teście z prawdziwymi dziećmi na próbie.
- **Płatność.** Funkcja zespołowa jako płatna ma sens, gdy płaci dorosły organizator (rodzic, nauczyciel, szkoła muzyczna, orkiestra), a dzieci dołączają bezpłatnie. To hipoteza do sprawdzenia w osobnym researchu o monetyzacji.
- **Bezpieczeństwo.** Nagrania głosu i gry dzieci to dane osobowe. Zespoły powinny być zamknięte, zakładane przez dorosłego, bez publicznego profilu i bez wiadomości tekstowych między dziećmi.
- **Czego nie robić:** własnego silnika do gry na żywo. Jeśli kiedyś pojawi się taka potrzeba u starszych użytkowników z komputerem i kablem, lepiej odesłać ich do Jamulusa lub JackTripa.

---

## Część C. Asystent AI dla każdego gracza

### C1. Co robią inni i co wiadomo o skuteczności

Fakty o produktach:

- **Yousician**: rozpoznaje grę przez mikrofon urządzenia i daje natychmiastową informację zwrotną w trakcie gry. [87] Rozwija też „AI Guitar Teacher”, rozmawiającego, adaptacyjnego nauczyciela; według studium przypadku dostawcy narzędzi jest on już w App Store i jest udostępniany stopniowo. [88] W App Store jest aplikacja „AI Guitar Lessons & Teacher” firmy Yousician Ltd. [89]
- **Simply (Simply Piano)**: nie znalazłem ogłoszenia o asystencie opartym na generatywnej AI (?).
- **Trala**: aplikacja do skrzypiec z informacją zwrotną o intonacji i rytmie; w 2025 przejęta przez Learnfield, właściciela Skoove. [90] [91] Wcześniej łączyła aplikację z lekcjami u żywych nauczycieli; część nauczycieli przeniosła swoich uczniów na inną platformę (?). [92] Profil firmy opisuje wniosek założycieli: sama technologia oceny nie wystarczyła, potrzebny był program nauczania i ludzie. [93]
- **Duolingo Max**: funkcje Roleplay i Video Call z postacią Lily, tylko w aplikacji mobilnej. [94] Uruchomione w marcu 2023 na modelu GPT-4. [95] Cena w USA około 29,99 USD miesięcznie według źródła wtórnego (?). [96]
- **Khanmigo**: 4 USD miesięcznie lub 44 USD rocznie; w planie rodzinnym rodzic dodaje dzieci ze swojego konta, widzi historię ich rozmów i dostaje alerty moderacji. [97] Osoby poniżej 18 lat potrzebują konta założonego przez rodzica. [98]

Fakty o dowodach:

- **Khanmigo, szkoły.** Dwuletnie badanie z losowym przydziałem w 18 szkołach średnich pierwszego stopnia w Tennessee (NBER, 2026). [99] Według omówienia Khan Academy, która jest stroną zainteresowaną, analiza dodatkowa dla uczniów poniżej poziomu klasy dała efekt 0,14 odchylenia standardowego przy pełnym roku aktywnego udziału; typowy zakres dla programów do ćwiczenia matematyki to 0,05–0,20. [100] Samego artykułu nie czytałem w całości.
- **Studenci fizyki.** Badanie z losowym przydziałem (Scientific Reports, 2025): studenci uczyli się z dedykowanym tutorem AI znacząco więcej i w krótszym czasie niż na zajęciach z aktywnym uczeniem, i byli bardziej zaangażowani. To dorośli studenci i starannie zaprojektowany tutor, nie dzieci. [101]
- **Nauka gry.** Przegląd systematyczny badań o informacji zwrotnej dostarczanej przez technologię objął 29 prac. Przypomina, że informacja zwrotna nie zawsze pomaga: w klasycznej metaanalizie ponad jedna trzecia efektów była ujemna, a wynik zależy od tego, co informacja mówi i na co kieruje uwagę. [102]
- Istnieje badanie z randomizacją nad informacją zwrotną w czasie rzeczywistym przy nauce smyczkowania. [103] O skuteczności Yousician znalazłem rozprawę, a nie duże badanie z losowym przydziałem. [104]

Interpretacja:

- Dowody na tutorów AI dotyczą matematyki i fizyki, i są umiarkowane. Dla czatu AI w nauce gry u dzieci nie znalazłem żadnego mocnego badania.
- Najlepiej udokumentowany jest prostszy mechanizm: konkretna informacja zwrotna o zadaniu. Właśnie to Grajek już mierzy (dokładność nut, odchyłki rytmu).
- Lekcja z Trali: ocena gry to za mało, potrzebna jest ścieżka ćwiczeń i człowiek w tle (rodzic, nauczyciel).

### C2. Model kosztów

Fakty, ceny publiczne za 1 mln tokenów (token to kawałek słowa; ceny w USD, wejście / wyjście):

| Model | Wejście | Wyjście | Źródło |
| --- | --- | --- | --- |
| Claude Haiku 5.5 (kontekst do 100 tys.) | 0,10 | 0,50 | [105] |
| Claude Sonnet 5.5 | 2,00 | 10,00 | [105] |
| OpenAI gpt-6-luna | 0,10 | 0,50 | [106] |
| OpenAI gpt-6.2-sol | 2,00 | 10,00 | [106] |
| Google Gemini 3.5 Flash-Lite | 0,30 | 2,50 | [107] |

- Anthropic: przetwarzanie wsadowe (odpowiedź nie od razu) kosztuje połowę ceny, dla Haiku 5.5 to 0,05 / 0,25. [105] Nowsze modele Claude używają tokenizera, który daje około 30% więcej tokenów na ten sam tekst. [108]
- Google: Batch API obniża koszt o 50%. [107]

Moje założenia (nie fakty):

- Wiadomość po ćwiczeniu: 1500 tokenów wejścia (instrukcja, dane z sesji, poprzednie podsumowanie) i 250 tokenów wyjścia; 20 sesji w miesiącu. Razem 30 000 wejścia i 5000 wyjścia.
- Wolny czat: 20 dni w miesiącu po 10 wymian, średnio 3000 tokenów wejścia na wymianę (historia rozmowy rośnie) i 300 wyjścia. Razem 600 000 wejścia i 60 000 wyjścia.

Wynik (obliczenie z powyższych cen i założeń, USD na aktywnego gracza miesięcznie):

| Model | Wiadomość po ćwiczeniu | Wolny czat |
| --- | --- | --- |
| Claude Haiku 5.5 lub gpt-6-luna | 0,0055 | 0,09 |
| Gemini 3.5 Flash-Lite | 0,0215 | 0,33 |
| Claude Sonnet 5.5 lub gpt-6.2-sol | 0,11 | 1,80 |

Interpretacja:

- Koszt wiadomości po ćwiczeniu jest pomijalny nawet na droższym modelu. Tekst po polsku zużywa więcej tokenów niż angielski (?), ale nie zmienia to rzędu wielkości.
- Wolny czat jest kilkanaście razy droższy i ma nieograniczony górny pułap: jedno dziecko może rozmawiać godzinami. Wymaga limitów.
- Prawdziwy koszt asystenta to nie tokeny, tylko moderacja, obsługa zgód rodziców, testy bezpieczeństwa i odpowiedzialność prawna. Te koszty rosną skokowo właśnie przy wolnym czacie.

### C3. Bezpieczeństwo dzieci i prawo

Fakty, RODO:

- Art. 8 RODO: gdy podstawą przetwarzania jest zgoda, a usługa internetowa jest oferowana bezpośrednio dziecku, samodzielną zgodę może dać dziecko, które ukończyło 16 lat. Poniżej tego wieku zgodę wyraża lub zatwierdza rodzic albo opiekun. Administrator ma podjąć rozsądne starania, żeby to zweryfikować. Państwa mogą obniżyć próg najniżej do 13 lat. [109]
- Polska: projekt ustawy z 2018 roku obniżał próg do 13 lat. [110] Zapis usunięto, więc próg w Polsce wynosi 16 lat. [111]

Fakty, AI Act:

- Art. 50 ust. 1: system AI wchodzący w bezpośrednią interakcję z ludźmi ma być zaprojektowany tak, żeby człowiek wiedział, że rozmawia z AI, chyba że jest to oczywiste. [112] Obowiązki z art. 50 stosuje się od 2 sierpnia 2026. [113]
- Art. 5 ust. 1 lit. b: zakazane są systemy AI wykorzystujące słabości osób wynikające z wieku w sposób, który istotnie zniekształca zachowanie i powoduje lub może powodować poważną szkodę. [114]
- Załącznik III pkt 3 lit. b: do systemów wysokiego ryzyka należą systemy AI przeznaczone do oceny efektów uczenia się, także gdy wynik steruje procesem nauki, w instytucjach edukacyjnych i szkoleniowych wszystkich szczebli. [115] Przepisy o systemach wysokiego ryzyka z załącznika III stosuje się od 2 grudnia 2027 (po zmianie pakietem Digital Omnibus). [116]

Fakty, regulaminy dostawców:

- **Anthropic.** Własne usługi konsumenckie są dla osób od 18 lat. [117] Organizacje, które dają nieletnim bezpośredni kontakt z produktem na API, powinny wdrożyć m.in. weryfikację wieku, moderację i filtrowanie treści, monitorowanie i zgłaszanie problemów oraz materiały edukacyjne. Muszą też ujawniać, że użytkownik rozmawia z AI. Anthropic może udostępnić specjalną instrukcję systemową dla produktów dla dzieci i zapowiada okresowe audyty. [118] Za nieletniego uznaje każdą osobę poniżej 18 lat. [119]
- **OpenAI.** Wytyczne dla API obsługującego osoby poniżej 18 lat: zgodność z prawem ochrony dzieci; nie wolno przetwarzać danych osobowych dzieci poniżej 13 lat lub poniżej wieku zgody cyfrowej bez włączenia zerowej retencji danych; wymagane są informacje dostosowane do wieku, filtry treści i monitorowanie. [120]
- **Google.** Dodatkowe warunki Gemini API: nie wolno używać usług w aplikacji skierowanej do osób poniżej 18 lat lub takiej, z której takie osoby prawdopodobnie skorzystają. [121]

Interpretacja:

- Warunki Gemini API w obecnym brzmieniu wykluczają je dla Grajka. Anthropic i OpenAI dopuszczają produkty dla nieletnich pod warunkiem zabezpieczeń.
- Przy progu 16 lat w Polsce praktycznie każde konto ucznia wymaga konta rodzica i jego zgody. Dotyczy to całej aplikacji, nie tylko asystenta. Jest to sprzeczne z obecną zasadą projektu (ADR 0001), że dane dziecka nie opuszczają urządzenia, więc potrzebna jest nowa decyzja architektoniczna.
- Czy aplikacja konsumencka oceniająca grę jest „instytucją edukacyjną” w rozumieniu załącznika III, nie jest jasne (?). Ryzyko rośnie, jeśli Grajek trafi do szkół muzycznych lub wyniki będą służyć do klasyfikowania uczniów. To pytanie do prawnika.
- Zakaz z art. 5 dotyczy też mechanik motywacyjnych. Presja, sztuczny pośpiech czy zawstydzanie generowane przez AI wobec dzieci to obszar, którego trzeba unikać z zasady.
- Do modelu nie powinny trafiać żadne dane osobowe dziecka: ani imię, ani nagranie, ani swobodny tekst. Wystarczą liczby z sesji. To zmniejsza ryzyko na każdym z powyższych frontów.

Zabezpieczenia, które z tego wynikają (interpretacja):

1. Brak pola do swobodnego pisania przez dziecko. Dziecko wybiera najwyżej jeden z gotowych przycisków.
2. Model dostaje tylko uporządkowane dane z ćwiczenia i pseudonimowy identyfikator.
3. Odpowiedź ma stały format i ograniczoną długość; przed pokazaniem przechodzi automatyczne sprawdzenie (lista zakazanych tematów, długość, język).
4. Gdy sprawdzenie zawiedzie albo model jest niedostępny, aplikacja pokazuje wiadomość z szablonu bez AI.
5. Wyraźne oznaczenie, że wiadomość napisał program, a nie człowiek.
6. Rodzic widzi wszystkie wiadomości i może asystenta wyłączyć.
7. U dostawcy włączona zerowa retencja danych i przetwarzanie w UE, jeśli jest dostępne (?).

### C4. Rekomendacja: najmniejszy asystent, który daje wartość

Interpretacja:

- **Nazwa.** Nie „konto Hermes dla każdego gracza” i nie „wirtualny przyjaciel”, tylko „podsumowanie ćwiczenia” albo „trener”. Jednoznacznie program.
- **Wejście:** dane, które prototyp już zbiera: dokładność każdej nuty, odchyłki rytmu, tempo, grane utwory, czas ćwiczenia, historia z ostatnich dni.
- **Krok 1, bez AI.** Reguły wybierają jedną rzecz do pochwalenia i jedną do poprawy. Na przykład: najsłabszy takt, nuta najczęściej grana za nisko, pośpiech w ósemkach.
- **Krok 2, AI tylko jako redaktor.** Model dostaje wybrane fakty i pisze 2–3 zdania po polsku, językiem dla dziecka w danym wieku. Nie wybiera sam, co jest ważne, i nie wymyśla liczb.
- **Krok 3, następny krok.** Aplikacja proponuje konkretne ćwiczenie z biblioteki: ten sam takt wolniej, pętla dwóch taktów, ten sam utwór z podkładem.
- **Raz w tygodniu:** krótkie podsumowanie dla rodzica: ile dni ćwiczenia, co się poprawiło, nad czym dziecko pracuje.
- **Czego nie ma w wersji pierwszej:** czatu, głosu, pamięci o życiu prywatnym dziecka, powiadomień wywierających presję, porównywania z innymi dziećmi.
- **Dlaczego tak:** koszt jest poniżej 1 centa do około 11 centów na gracza miesięcznie; ryzyko prawne i wizerunkowe jest najmniejsze; a mechanizm opiera się na tym, co ma najlepsze oparcie w badaniach, czyli na konkretnej informacji zwrotnej o zadaniu.
- **Jak sprawdzić, czy działa:** porównać dwie grupy (z podsumowaniem i bez) pod kątem powrotu do ćwiczenia następnego dnia i poprawy wskazanego taktu. Jeśli sama wersja regułowa (krok 1 i 3) daje ten sam efekt co wersja z modelem, model można pominąć.

---

## Otwarte pytania i rzeczy niezweryfikowane

- Licencja ZAiKS lub wydawców na wyświetlanie nut chronionych utworów w aplikacji: zakres i stawki (?).
- Status prawny samych pochodów akordów w Polsce (?).
- Skutki licencji AGPL przy użyciu Audiveris lub homr jako narzędzia redakcyjnego (?).
- Licencja WebAudioFont i pochodzenie próbek w bankach brzmień (?).
- Czy ocena gry w aplikacji konsumenckiej podpada pod załącznik III AI Act (?).
- Rzeczywiste opóźnienia audio na typowych telefonach dzieci w Polsce i w sieciach LTE/5G (?).
- Czy tryb „w jednym pokoju” działa, gdy mikrofon słyszy kilka instrumentów naraz (?). Wymaga testu.
- Aktualne możliwości nowych modeli językowych w harmonizacji; znalezione badanie jest z 2024 roku (?).
- Dostępność przetwarzania w UE i zerowej retencji u wybranego dostawcy modelu (?).

## Źródła

Wszystkie widziane 2026-12-06.

1. MusicXML 4.0, wydanie i status W3C (fragment z wyszukiwarki). https://musicxml.com/for-developers (widziano 2026-12-06)
2. MusicXML: nota licencyjna W3C FSA (fragment z wyszukiwarki). https://w3.org/2021/06/musicxml40/listings/to20.xsl (widziano 2026-12-06)
3. MusicXML 4.1: postęp prac, 3.12.2026. https://www.w3.org/community/music-notation/2026/12/04/musicxml-progress-update-december-3-2026/ (widziano 2026-12-06)
4. MusicXML: element `<transpose>`. https://www.w3.org/2021/06/musicxml40/musicxml-reference/elements/transpose/ (widziano 2026-12-06)
5. MusicXML: skompresowane pliki .mxl. https://www.w3.org/2021/06/musicxml40/tutorial/compressed-mxl-files/ (widziano 2026-12-06)
6. MNX 1.0 draft specification. https://w3c-cg.github.io/mnx/docs/ (widziano 2026-12-06)
7. MEI: opis i licencja. https://music-encoding.org/about/ (widziano 2026-12-06)
8. MEI Guidelines 5.1 (fragment z wyszukiwarki). https://music-encoding.org/guidelines/v5/MEI_Guidelines_v5.1.pdf (widziano 2026-12-06)
9. Verovio: formaty wejściowe. https://book.verovio.org/toolkit-reference/input-formats.html (widziano 2026-12-06)
10. Standard ABC 2.1 (fragment z wyszukiwarki). https://abcwiki.org/abc:syntax-2.1 (widziano 2026-12-06)
11. ABC: propozycja transpozycji, wersja 13 (fragment z wyszukiwarki). https://abcnotation.com/wiki/abc:standard:v2.1:proposals:transposition:v13 (widziano 2026-12-06)
12. LilyPond: licencja GPL (fragment z wyszukiwarki). http://lilypond.org/gpl.html (widziano 2026-12-06)
13. MIDI vs MusicXML (źródło wtórne, fragment z wyszukiwarki). https://sheet-music.io/midi-vs-musicxml (widziano 2026-12-06)
14. MIDI: meta-zdarzenie tonacji (forum midi.org, fragment z wyszukiwarki). https://midi.org/community/midi-specifications/only-14-key-signature-allowed-in-midi (widziano 2026-12-06)
15. Humdrum: narzędzie trans (fragment z wyszukiwarki). https://humdrum.org/tool/trans (widziano 2026-12-06)
16. VexFlow na npm (fragment z wyszukiwarki). https://www.npmjs.com/package/vexflow (widziano 2026-12-06)
17. OpenSheetMusicDisplay (fragment z wyszukiwarki). https://opensheetmusicdisplay.org (widziano 2026-12-06)
18. OSMD: wtyczka transpozycji. https://opensheetmusicdisplay.org/blog/music-xml-transposition-plugin-released (widziano 2026-12-06)
19. Verovio: repozytorium i licencja (fragment z wyszukiwarki). https://github.com/rism-digital/verovio/ (widziano 2026-12-06)
20. Verovio: transpozycja. https://book.verovio.org/advanced-topics/transposition.html (widziano 2026-12-06)
21. abcjs: licencja (fragment z wyszukiwarki). https://github.com/paulrosen/abcjs/blob/main/LICENSE.md (widziano 2026-12-06)
22. abcjs: transpozycja. https://docs.abcjs.net/transposing/transposing (widziano 2026-12-06)
23. alphaTab na npm (fragment z wyszukiwarki). https://npmjs.com/package/@coderline/alphatab (widziano 2026-12-06)
24. alphaTab: obsługa MusicXML. https://alphatab.net/docs/formats/musicxml (widziano 2026-12-06)
25. tonal.js: repozytorium (fragment z wyszukiwarki). https://github.com/tonaljs/tonal (widziano 2026-12-06)
26. tonal.js: interwały i przykład Scale harmonizer. https://tonaljs.github.io/tonal/docs/basics/intervals (widziano 2026-12-06)
27. music21 na PyPI (fragment z wyszukiwarki). https://pypi.python.org/pypi/music21 (widziano 2026-12-06)
28. music21: figuredBass.realizer. https://music21.org/music21docs/moduleReference/moduleFiguredBassRealizer.html (widziano 2026-12-06)
29. Audiveris: repozytorium. https://github.com/Audiveris/audiveris (widziano 2026-12-06)
30. oemer: repozytorium. https://github.com/BreezeWhite/oemer (widziano 2026-12-06)
31. homr: repozytorium. https://github.com/liebharc/homr (widziano 2026-12-06)
32. Benchmark OMR opublikowany przez dostawcę Sheetly (źródło zainteresowane). https://www.trysheetly.com/compare/omr-benchmark (widziano 2026-12-06)
33. Sheet Music Transformer: wyniki (fragment z wyszukiwarki). https://github.com/antoniorv6/SMT (widziano 2026-12-06)
34. Soundslice: skaner nut. https://www.soundslice.com/sheet-music-scanner/ (widziano 2026-12-06)
35. DeepBach (ICML 2017). https://arxiv.org/abs/1612.01010 (widziano 2026-12-06)
36. Coconet (Magenta). https://magenta.tensorflow.org/coconet (widziano 2026-12-06)
37. Bach Doodle Dataset (fragment z wyszukiwarki). https://magenta.tensorflow.org/datasets/bach-doodle (widziano 2026-12-06)
38. Ocena LLM w zadaniach muzyki symbolicznej (arXiv 2407.21531). https://arxiv.org/pdf/2407.21531 (widziano 2026-12-06)
39. ZAiKS Akademia: domena publiczna. https://akademia.zaiks.org.pl/wiedza/domena-publiczna (widziano 2026-12-06)
40. Ustawa o prawie autorskim, art. 36 (fragment z wyszukiwarki). https://isap.sejm.gov.pl/isap.nsf/download.xsp/WDU20250000024/U/D20250024Lj.pdf (widziano 2026-12-06)
41. ZAiKS Akademia: opracowanie utworu folkowego. https://akademia.zaiks.org.pl/wiedza/jak-zarejestrowac-w-zaiks-ie-opracowanie-utworu-folkowego (widziano 2026-12-06)
42. IMSLP: Public domain. https://imslp.org/wiki/public_domain (widziano 2026-12-06)
43. Mutopia Project. https://www.mutopiaproject.org/ (widziano 2026-12-06)
44. OpenScore Lieder: repozytorium. https://github.com/OpenScore/Lieder (widziano 2026-12-06)
45. OpenScore Lieder: katalog (fragment z wyszukiwarki). https://fourscoreandmore.org/openscore/lieder/ (widziano 2026-12-06)
46. Project Kolberg. https://projectkolberg.org (widziano 2026-12-06)
47. Polska Biblioteka Muzyczna: Oskar Kolberg (fragment z wyszukiwarki). https://polskabibliotekamuzyczna.pl/kolberg-oskar?lang=en (widziano 2026-12-06)
48. Polona: muzyka dla dzieci (fragment z wyszukiwarki). https://polona.pl/objects?page=0&size=24&sort=OLDEST&copyright=&metatype=muzyka%20dla%20dzieci (widziano 2026-12-06)
49. Music Admin: print rights (źródło wtórne). https://www.musicadmin.com/guides/what-are-print-rights/ (widziano 2026-12-06)
50. ZAiKS: licencje. https://zaiks.org.pl/licencje (widziano 2026-12-06)
51. Yousician Support: dostępność piosenek. https://support.yousician.com/hc/en-us/articles/360000758937-Why-can-t-I-find-a-popular-song-in-Yousician (widziano 2026-12-06)
52. Reddit, konto u/YousicianOfficial: katalog Sony Music (fragment z wyszukiwarki). https://www.reddit.com/r/yousician/comments/1uorv9s/regarding_sony_musics_catalog_removal_from/ (widziano 2026-12-06)
53. OUP: nuty w Simply Piano. https://corp.oup.com/news/oxford-university-press-sheet-music-now-available-on-simply-piano (widziano 2026-12-06)
54. iReal Pro: Melody and lyrics. https://technimo.helpshift.com/hc/en/3-ireal-pro/faq/128-melody-and-lyrics/ (widziano 2026-12-06)
55. iReal Pro: style podkładów. https://www.irealpro.com/learn/backing-track-styles (widziano 2026-12-06)
56. PG Music: RealTracks (fragment z wyszukiwarki). https://pgmusic.com/realtracks.all.php?max=488&min=1&os=win (widziano 2026-12-06)
57. Tone.js: repozytorium (fragment z wyszukiwarki). https://github.com/Tonejs/Tone.js (widziano 2026-12-06)
58. WebAudioFont: repozytorium. https://github.com/surikov/webaudiofont (widziano 2026-12-06)
59. GeneralUser GS: licencja. https://github.com/mrbumpy409/GeneralUser-GS/blob/main/documentation/LICENSE.txt (widziano 2026-12-06)
60. Suno: prawa w płatnej subskrypcji. https://help.suno.com/en/articles/9601665 (widziano 2026-12-06)
61. Warner Music i Suno: ugoda (fragment z wyszukiwarki). https://finance.yahoo.com/news/warner-music-signs-deal-ai-195731297.html (widziano 2026-12-06)
62. Universal: umowa licencyjna dot. muzyki AI (fragment z wyszukiwarki). https://courthousenews.com/universal-says-struck-first-licensing-deal-for-ai-music/ (widziano 2026-12-06)
63. Stable Audio: licencja komercyjna. https://kb.stability.ai/knowledge-base/stable-audio-commerical-and-usage-licensing (widziano 2026-12-06)
64. Stable Audio: dane treningowe (fragment z wyszukiwarki). https://stability.ai/explainers/how-stable-audios-training-data-licensing-works (widziano 2026-12-06)
65. Rottondi, Chafe, Allocchio, Sarti: An Overview on Networked Music Performance Technologies (IEEE Access 2016). https://ieeexplore.ieee.org/document/7769205 (widziano 2026-12-06)
66. Chafe, Cáceres, Gurevich 2010, Perception. https://pubmed.ncbi.nlm.nih.gov/20842974 (widziano 2026-12-06)
67. FarPlay: Latency. https://farplay.io/latency/ (widziano 2026-12-06)
68. JackTrip: FAQ. https://support.jacktrip.com/virtual-studio-frequently-asked-questions-faqs (widziano 2026-12-06)
69. Jamulus: FAQ. https://jamulus.app/wiki/FAQ (widziano 2026-12-06)
70. Jamulus: Getting started. https://jamulus.io/wiki/Getting-Started (widziano 2026-12-06)
71. FarPlay: Requirements. https://farplay.io/requirements/ (widziano 2026-12-06)
72. FarPlay: Quickstart (fragment z wyszukiwarki). https://farplay.io/quickstart/ (widziano 2026-12-06)
73. JamKazam: wymagany sprzęt. https://jamkazam.freshdesk.com/en/support/solutions/articles/66000122533 (widziano 2026-12-06)
74. Mix: start Elk Live (dawniej Aloha). https://mixonline.com/technology/news-products/elk-live-realtime-remote-collaboration-service-launches (widziano 2026-12-06)
75. Sound On Sound: recenzja Elk Live. https://www.soundonsound.com/reviews/elk-live (widziano 2026-12-06)
76. SonoBus w Google Play (fragment z wyszukiwarki). https://play.google.com/store/apps/details?hl=en_US&id=com.sonosaurus.sonobus (widziano 2026-12-06)
77. SonoBus: README (fragment z wyszukiwarki). https://github.com/sonosaurus/sonobus/blob/main/README.md (widziano 2026-12-06)
78. Axios: Aloha by Elk (2020). https://www.axios.com/2020/08/11/5g-music-wifi-aloha-elk-latency-remote-bands (widziano 2026-12-06)
79. Android NDK: Audio latency. https://developer.android.com/ndk/guides/audio/audio-latency.md.txt (widziano 2026-12-06)
80. BandLab: komunikat prasowy, 19.11.2025. https://bandlabtechnologies.com/news/bandlab-finalist-apple-2025-iphone-app-of-the-year/ (widziano 2026-12-06)
81. Digitcog: BandLab i współpraca w czasie rzeczywistym (źródło wtórne, słabe). https://digitcog.com/why-did-bandlab-remove-real-time-collaboration-explained/ (widziano 2026-12-06)
82. Acapella from PicPlayPost w App Store (fragment z wyszukiwarki). https://apps.apple.com/app/acapella-from-picplaypost/id924635678 (widziano 2026-12-06)
83. Smule: Collabs (fragment z wyszukiwarki). https://smule.zendesk.com/hc/en-us/articles/360001428286-Collabs- (widziano 2026-12-06)
84. Soundtrap for Education (fragment z wyszukiwarki). https://schools.soundtrap.com/edu/ (widziano 2026-12-06)
85. MBW: Spotify sprzedaje Soundtrap (fragment z wyszukiwarki). https://www.musicbusinessworldwide.com/after-acquiring-soundtrap-in-2017-spotify-sells-the-music-making-platform-back-to-its-founders/ (widziano 2026-12-06)
86. Tonic Music w Google Play (fragment z wyszukiwarki). https://play.google.com/store/apps/details?hl=en&id=com.pocketconservatory.android (widziano 2026-12-06)
87. Yousician: press (fragment z wyszukiwarki). https://yousician.com/press (widziano 2026-12-06)
88. Maxim AI: studium przypadku Yousician (materiał dostawcy). https://www.getmaxim.ai/blog/building-the-future-of-music-education-yousicians-journey-with-maxim-ai/ (widziano 2026-12-06)
89. App Store: AI Guitar Lessons & Teacher, Yousician Ltd (fragment z wyszukiwarki). https://apps.apple.com/us/app/ai-guitar-lessons-teacher/id1640426327 (widziano 2026-12-06)
90. Trala w App Store. https://apps.apple.com/us/app/trala-learn-violin/id1143205265?platform=mac (widziano 2026-12-06)
91. Skoove: przejęcie Trali. https://www.skoove.com/blog/trala-joins-the-band/ (widziano 2026-12-06)
92. Virtu.Academy: przejście nauczycieli Trali (fragment z wyszukiwarki). https://www.virtu.academy/trala-signup (widziano 2026-12-06)
93. YesPress: profil Trali (źródło wtórne). https://yespress.io/trala-inc (widziano 2026-12-06)
94. Duolingo: What is Duolingo Max?. https://www.duolingo.com/help/what-is-duolingo-max (widziano 2026-12-06)
95. Duolingo: zapowiedź Duolingo Max, 14.03.2023 (fragment z wyszukiwarki). https://blog.duolingo.com/duolingo-max/ (widziano 2026-12-06)
96. Cena Duolingo Max (źródło wtórne, fragment z wyszukiwarki). https://www.easygrader.net/blog/duolingo-max/ (widziano 2026-12-06)
97. Khanmigo: cennik. https://www.khanmigo.ai/pricing (widziano 2026-12-06)
98. Khanmigo dla rodziców (fragment z wyszukiwarki). https://www.khanmigo.ai/parents (widziano 2026-12-06)
99. NBER w35620: One Click Away, AI Tutoring with Khanmigo (fragment z wyszukiwarki). https://nber.org/papers/w35620 (widziano 2026-12-06)
100. Khan Academy: omówienie badania NBER (strona zainteresowana). https://blog.khanacademy.org/what-i-found-compelling-in-a-new-randomized-trial-of-khan-academy-in-math-intervention (widziano 2026-12-06)
101. Kestin i in., Scientific Reports 2025. https://www.nature.com/articles/s41598-025-97652-6 (widziano 2026-12-06)
102. Przegląd systematyczny: informacja zwrotna przez technologię w nauce gry. https://pmc.ncbi.nlm.nih.gov/articles/PMC13710021 (widziano 2026-12-06)
103. Badanie z randomizacją: informacja zwrotna w nauce smyczkowania (fragment z wyszukiwarki). https://pmc.ncbi.nlm.nih.gov/articles/PMC8107276 (widziano 2026-12-06)
104. Rozprawa o skuteczności Yousician, Zenodo 2025 (fragment z wyszukiwarki). https://doi.org/10.5281/zenodo.16786910 (widziano 2026-12-06)
105. Anthropic List Prices, 2026-11-09. https://assets.claude.com/a04aca860a54b7323e33f449706e9b43680e1346.pdf (widziano 2026-12-06)
106. OpenAI: cennik API. https://developers.openai.com/api/docs/pricing (widziano 2026-12-06)
107. Google: cennik Gemini Developer API. https://aistudio.google.com/docs/pricing (widziano 2026-12-06)
108. Anthropic: dokumentacja cen. https://platform.claude.com/docs/en/about-claude/pricing (widziano 2026-12-06)
109. RODO art. 8 (tekst przepisu). https://komentarzrodo.pl/rodo-komentarz/rozdzial-2/art-8 (widziano 2026-12-06)
110. Prawo.pl/PAP: projekt ustawy z progiem 13 lat. https://prawo.pl/prawnicy-sady/rzadowy-komitet-ds-europejskich-zaakceptowal-projekt-ustawy-o-ochronie-danych-osobowych,74020.html (widziano 2026-12-06)
111. Próg 16 lat w Polsce (źródło wtórne). https://narodowe.pl/rodo-a-ochrona-dzieci-w-internecie-co-sie-zmieni (widziano 2026-12-06)
112. AI Act, art. 50. https://ai-act-service-desk.ec.europa.eu/en/ai-act/article-50 (widziano 2026-12-06)
113. Komisja Europejska: wytyczne do art. 50 (fragment z wyszukiwarki). https://digital-strategy.ec.europa.eu/en/policies/guidelines-ai-transparency-obligations (widziano 2026-12-06)
114. AI Act, art. 5. https://ai-act-service-desk.ec.europa.eu/en/ai-act/article-5 (widziano 2026-12-06)
115. AI Act, załącznik III. https://artificialintelligenceact.eu/annex/3/ (widziano 2026-12-06)
116. AI Act: harmonogram wdrożenia. https://ai-act-service-desk.ec.europa.eu/en/ai-act/timeline/timeline-implementation-eu-ai-act (widziano 2026-12-06)
117. Anthropic: Child safety guidance for developers. https://support.claude.com/en/articles/15591275-child-safety-guidance-for-developers (widziano 2026-12-06)
118. Anthropic: wytyczne dla organizacji obsługujących nieletnich. https://support.anthropic.com/en/articles/9307344-responsible-use-of-anthropic-s-models-guidelines-for-organizations-serving-minors (widziano 2026-12-06)
119. Anthropic: Usage Policy. https://www.anthropic.com/legal/aup (widziano 2026-12-06)
120. OpenAI: Under-18 guidance. https://developers.openai.com/api/docs/guides/safety-checks/under-18-api-guidance (widziano 2026-12-06)
121. Google: Gemini API Additional Terms of Service. https://ai.google.dev/gemini-api/terms?hl=en (widziano 2026-12-06)
