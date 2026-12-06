# Grajek: aplikacja natywna czy PWA? Raport z researchu

Data opracowania: 2026-12-06. Autor: agent badawczy (research w sieci, bez własnych pomiarów).

**Jak czytać ten raport**

- Każdy fakt ma odnośnik `[n]` do listy źródeł na końcu. Każde źródło ma URL i datę obejrzenia (wszystkie: 2026-12-06).
- **Fakt** = wprost ze źródła. **Interpretacja** = mój wniosek, zawsze oznaczony słowem „Interpretacja”.
- `(?)` = rzecz niezweryfikowana w źródle pierwotnym (np. znana tylko z nagłówka wyszukiwarki, z jednego bloga albo z pamięci modelu).
- Nie wykonałem żadnych pomiarów. Wszystkie liczby pochodzą ze źródeł. Tam, gdzie liczb nie ma, piszę to wprost.
- Krótki słowniczek jest na końcu (sekcja 8).

---

## 0. Wniosek w pięciu zdaniach

1. Dla **jednego ucznia grającego do metronomu lub podkładu** PWA prawdopodobnie wystarczy technicznie, ale tego nie da się rozstrzygnąć z dokumentacji: **nie znalazłem żadnych wiarygodnych, opublikowanych pomiarów opóźnienia i jittera Web Audio na iPhonie ani w Chrome na Androidzie** (jedyne rzetelne pomiary przeglądarek, jakie znalazłem, dotyczą komputerów [12]). Trzeba zmierzyć samemu, protokół jest w sekcji 6.
2. Stałe opóźnienie da się skalibrować. Problemem jest **zmienność** (jitter, zmiana po przełączeniu słuchawek, Bluetooth). To ona decyduje, nie sama wielkość opóźnienia.
3. Największe udokumentowane słabości PWA na iOS nie dotyczą opóźnienia, tylko **otoczki**: ponowne pytanie o mikrofon przy każdym uruchomieniu zainstalowanej PWA [2][3], kłopoty z głośnością i trasą dźwięku przy włączonym mikrofonie [5][6], powiadomienia push tylko po ręcznym dodaniu do ekranu początkowego [39], brak obecności w App Store.
4. **Multiplayer „zespół gra razem online w czasie rzeczywistym”** to osobna liga: badania mówią o granicy rzędu 25–40 ms opóźnienia w jedną stronę [63]. To cel trudny nawet natywnie, a w przeglądarce na telefonie w praktyce nierealny (Interpretacja).
5. Rekomendacja: **zostać przy kodzie React, zmierzyć, a następnie opakować w Capacitor** (sklepy, push, płatności). Natywną wtyczkę audio (Swift + Kotlin) dopisać **tylko jeśli pomiary nie przejdą progów**. Pełna aplikacja natywna dopiero wtedy, gdy rdzeniem produktu stanie się multiplayer na żywo.

---

## 1. Web Audio i getUserMedia: ograniczenia w 2026

### 1.1 iOS Safari i zainstalowana PWA

**Opóźnienie wejścia/wyjścia**

- Fakt: `AudioContext.outputLatency` (szacowane opóźnienie wyjścia) działa w Safari na iOS od wersji 18.4 [8].
- Fakt: autorzy pracy z Web Audio Conference 2025 piszą, że `outputLatency` i podobne właściwości „nigdy nie mogą być użyte jako punkt odniesienia” do kompensacji opóźnienia nagrania i że potrzebny jest realny pomiar akustyczny [12].
- Fakt: ta sama praca zmierzyła opóźnienie w obie strony (round-trip) tylko na komputerach, po 100 prób: Safari 18.4 na MacBooku Pro średnio 100,02 ms z odchyleniem 0,00 ms; Chrome na tym samym Macu 52,33 ms (odch. 1,14 ms); Chrome na Ubuntu 64,50 ms (odch. 7,94 ms, zakres 49–85 ms) [12]. **Pomiarów na telefonach tam nie ma.**
- Fakt: istnieją gotowe narzędzia do takiego pomiaru w przeglądarce: weblatencytest (sygnał MLS, korelacja krzyżowa) i tester audio.js (10 „ćwierknięć”, mediana i rozrzut) [67].
- Luka: nie znalazłem opublikowanych pomiarów round-trip dla Safari na iPhonie. Każda liczba, którą ktoś poda bez pomiaru, to zgadywanie.

**echoCancellation / noiseSuppression / autoGainControl**

- Fakt: błąd WebKit „ograniczenie echoCancellation nie działa” został naprawiony w 2019 r. Inżynier WebKit napisał wtedy: ustawienie `echoCancellation: false` wyłącza jednocześnie redukcję echa i automatyczną regulację głośności (AGC); osobna obsługa `autoGainControl` dostała oddzielne zgłoszenie [1].
- Fakt: w tym samym wątku użytkownicy zgłaszali, że mimo wyłączenia pozostaje filtr obcinający wysokie częstotliwości (ok. 12 kHz); WebKit uznał to za osobny temat do zbadania [1]. Stan na 2026 nieznany (?).
- Interpretacja: dla klarnetu (podstawowe częstotliwości dużo poniżej 12 kHz) taki filtr nie przeszkadza w wykrywaniu wysokości. Ważniejsze jest, czy AGC i redukcja szumu faktycznie się wyłączają. To trzeba sprawdzić testem (sekcja 6, test C), bo przeglądarka może zignorować prośbę.

**Sesja audio: głośność i trasa dźwięku przy włączonym mikrofonie**

- Fakt: Safari ma Audio Session API (`navigator.audioSession.type`), w tym typ `play-and-record`; MDN oznacza je jako eksperymentalne i o ograniczonej dostępności. Ścieżka mikrofonu z `getUserMedia` domyślnie przełącza sesję na `play-and-record` [4].
- Fakt (relacje deweloperów): po włączeniu mikrofonu iOS Safari ścisza odtwarzanie albo kieruje je na słuchawkę do rozmów; w natywnym kodzie ustawia się opcję „domyślnie na głośnik”, a w Safari takiej opcji nie ma [5][6].
- Interpretacja: to bezpośrednio dotyczy funkcji „podkład gra podczas nagrywania”. Na głośniku telefonu może być cicho lub nieprzewidywalnie; ze słuchawkami przewodowymi powinno być lepiej. Do sprawdzenia w teście E.

**Częstotliwość próbkowania**

- Fakt: WebKit dodał poprawną obsługę `AudioContextOptions.sampleRate` (zgłoszenie z 2020 r., status „naprawione”) [13].
- Fakt: w Chromium wymuszenie innej częstotliwości niż sprzętowa dodaje opóźnienie, bo kontekst musi przepróbkować dźwięk [14].
- Interpretacja: nie wymuszać częstotliwości; czytać `audioContext.sampleRate` i liczyć czas w próbkach.

**AudioWorklet**

- Fakt: AudioWorklet działa w Safari na iOS od 14.5 i w Chrome na Androidzie [7].
- Interpretacja: to najważniejsze narzędzie do stabilnego pomiaru rytmu w przeglądarce. Czas zdarzeń trzeba liczyć z numerów próbek w wątku audio, a nie z zegara JavaScript. Autorzy pracy WAC 2025 potwierdzają, że pętla zdarzeń JavaScript wprowadza nieprzewidywalny jitter poza domeną audio [12].

**Tło i ekran blokady**

- Fakt: zgłoszenie WebKit: jeśli strona nagrywająca dźwięk jest w tle dłużej niż ok. 30 s, ścieżka audio przechodzi w stan „ended” i trzeba ponownie wywołać `getUserMedia` [9] (zgłoszenie z 2019 r.; stan dziś (?)).
- Fakt: na forum Apple opisano, że w PWA odtwarzanie z ekranu blokady przestaje działać po 30 s pauzy, aż do powrotu aplikacji na pierwszy plan [10].
- Fakt: w aplikacji z WebView mikrofon jest wyciszany w tle lub po zablokowaniu ekranu, chyba że aplikacja natywna zadeklaruje tryb pracy audio w tle (`UIBackgroundModes: audio`) [11].
- Interpretacja: ćwiczenie z instrumentem odbywa się przy włączonym ekranie, więc to mały problem. Trzeba tylko poprawnie wznawiać sesję po powrocie z tła.

**Trwałość zgody na mikrofon w zainstalowanej PWA**

- Fakt: otwarte zgłoszenie WebKit (środowisko: iPhone 14, iOS 26.6.2): aplikacja z ekranu początkowego pyta o kamerę/mikrofon ponownie **przy każdym uruchomieniu**, bez opcji „zawsze zezwalaj”, którą ma Safari w ustawieniach witryny [2].
- Fakt: w drugim zgłoszeniu użytkownicy piszą, że problem wrócił około wersji 26.3.1, a ostatnio działało w 26.2 (styczeń 2026); dodatkowo ponowne pytanie pojawia się, gdy ekran zgaśnie przy aktywnym strumieniu [3].
- Interpretacja: dla dzieci to realna przeszkoda (okno systemowe przy każdym ćwiczeniu). To jeden z najmocniejszych argumentów za opakowaniem natywnym.

**Słuchawki Bluetooth**

- Fakt: deweloper natywnej aplikacji perkusyjnej pisze na forum Apple, że przy AirPods rzeczywiste opóźnienie różni się od wartości podawanej przez system i zmienia się w czasie; nie dostał rozwiązania [22].
- Fakt (blog dewelopera, jedno źródło): opóźnienie round-trip przez Bluetooth to typowo 230–310 ms, zależne od modelu słuchawek, kodeka i warunków radiowych; system nie udostępnia wiarygodnej wartości [23].
- Fakt: nagrywanie wysokiej jakości przez Bluetooth (iOS 26) „nie jest obecnie obsługiwane w Unii Europejskiej” [24].
- Interpretacja: Bluetooth jest problemem **również natywnie**. Natywna aplikacja tego nie naprawia; może co najwyżej wykryć trasę i wymusić kalibrację. W obu wariantach: zalecać słuchawki przewodowe lub głośnik.

### 1.2 Android Chrome

- Fakt: inżynier Google w zgłoszeniu Chromium: dla najlepszej jakości nagrania należy użyć `echoCancellation: false`, a najlepiej wyłączyć wszystkie efekty [15].
- Fakt: to samo zgłoszenie (listopad 2025): w Chrome na Androidzie od wersji 142 jakość nagrania mocno spadła („cicho, bardzo poszarpane”, zależnie od urządzenia) właśnie przy `echoCancellation: false` [15]. Wcześniejsze zgłoszenie: po aktualizacji do Androida 13 na Pixelu 5 `getUserMedia` z wyłączoną redukcją echa przestało działać poprawnie [66a].
- Fakt: w zgłoszeniu o dużym opóźnieniu Web Audio na Androidzie inżynier Chromium wskazał bazowe opóźnienie ok. 80 ms na telefonie, który prawdopodobnie nie zgłasza obsługi trybu niskich opóźnień [14].
- Fakt: w zgłoszeniu zbiorczym o opóźnieniu round-trip Web Audio użytkownik raportował najlepszy wynik 23 ms na macOS przy `latencyHint: 0` (komputer, nie telefon) [66].
- Fakt: dokumentacja Androida: opóźnienie round-trip „bardzo się różni zależnie od modelu urządzenia i wersji Androida”, a system nie ma API do odczytania opóźnienia w trakcie działania [16].
- Interpretacja: na Androidzie ryzykiem jest rozrzut między modelami i regresje w kolejnych wersjach Chrome. Android PWA wymaga testów na kilku tanich telefonach, nie tylko na Pixelu.
- Luka: zachowanie zgody na mikrofon, tła i Bluetooth w Chrome na Androidzie nie zostało przeze mnie zweryfikowane w źródłach pierwotnych (?). Do sprawdzenia w teście E.

---

## 2. Co daje kod natywny

**Niskie opóźnienie**

- Fakt (iOS): `setPreferredIOBufferDuration` pozwala prosić o mały bufor; minimum to co najmniej 0,005 s (256 próbek), „może być mniej zależnie od sprzętu” [18]. Deweloper na forum Apple ustawia 64 próbki przy 48 kHz (ok. 1,33 ms) i pisze, że z wbudowanym lub przewodowym sprzętem opóźnienie da się łatwo oszacować [22].
- Fakt (iOS): tryb sesji „measurement” minimalizuje systemowe przetwarzanie sygnału wejścia i wyjścia [19]. Sesja udostępnia też właściwości opóźnienia wejścia i wyjścia [18a].
- Fakt (dane społecznościowe Superpowered, ponad 2,9 mln pomiarów, głównie starsze wersje iOS): iPhone’y przy buforze 32–64 próbek typowo 7–10 ms round-trip, ale zdarzają się wyniki rzędu setek ms [21]. To dane zgłaszane przez użytkowników, nie laboratorium.
- Fakt (Android): średnie opóźnienie round-trip 20 najpopularniejszych telefonów spadło ze 109 ms (styczeń 2017) do 39 ms (styczeń 2021); w 2017 r. rozrzut między modelami wynosił 222 ms [17]. Wymóg zgodności dla urządzeń „pro audio” to 20 ms lub mniej, przy czym dokumentacja zaznacza, że muzycy zwykle potrzebują 10 ms [16].
- Fakt: Oboe to biblioteka C++ Google, która używa AAudio na Androidzie 8.1+ i poprawia znane błędy urządzeń [65].
- Luka: nie znalazłem świeżych (2025–2026) tabel pomiarów dla konkretnych modeli. Dane Androida kończą się na 2021 r.

**Jednoczesne odtwarzanie i nagrywanie, echo**

- Fakt: iOS ma wbudowane przetwarzanie głosu z redukcją echa, włączane jedną metodą na węźle wejścia/wyjścia (od iOS 13) [20].
- Interpretacja: redukcja echa projektowana jest pod mowę i może zniekształcać dźwięk instrumentu. Natywnie masz za to pełną kontrolę: tryb bez przetwarzania plus znane, stabilne opóźnienie pozwalają odjąć podkład samodzielnie albo po prostu wymagać słuchawek. W przeglądarce masz tylko przełącznik „wszystko albo nic”.

**ML na urządzeniu do wykrywania wysokości**

- Fakt: CREPE przekonwertowany na LiteRT (dawne TFLite), pełny model na GPU telefonu Pixel 8a: ok. 75 ms na ramkę, plik 44,5 MB [25].
- Fakt: Basic Pitch (Spotify) ma oficjalny pakiet JavaScript działający w przeglądarce [26]. Zewnętrzne opracowanie ocenia go jako „co najwyżej prawie w czasie rzeczywistym (okna)” i stwierdza, że do transkrypcji polifonicznej na żywo „nic gotowego nie schodzi poniżej ok. 100 ms” [30] (źródło wtórne).
- Fakt: Safari 26 (iOS 26) dodało WebGPU [28]. Jednocześnie tabela zgodności ONNX Runtime Web nadal pokazuje WebGPU jako niewspierane w Safari na iOS (WebAssembly jest wspierane wszędzie) [27], a w repozytorium jest zgłoszenie o awarii po ok. 500 wnioskowaniach WebGPU w Safari na iOS 26.3 [29].
- Fakt: istnieje otwarta biblioteka React Native do stroika: przechwytywanie przez AVAudioEngine (iOS) i Oboe (Android), wykrywanie wysokości algorytmem pYIN w C++ w osobnym wątku [51].
- Interpretacja: dla instrumentu jednogłosowego (klarnet) klasyczny algorytm (McLeod/YIN) w JavaScript lub WebAssembly wystarcza i **ML nie jest powodem, by iść w natywność**. Dla polifonii (pianino, gitara) ML będzie potrzebny, ale informacja zwrotna „natychmiast” jest dziś trudna na każdej platformie; realny jest tryb „ocena po zagraniu frazy”.

---

## 3. Dystrybucja i pieniądze

### 3.1 Prowizje i zasady płatności (stan na 2026-12-06)

**Apple, Unia Europejska** (nowe warunki obowiązują od 1 października 2026 r.) [31][32]:

| Sposób sprzedaży | Stawka standardowa | Stawka obniżona* |
|---|---|---|
| Zakup w aplikacji Apple (IAP) | 26% | 15% |
| Alternatywna płatność wewnątrz aplikacji | 20% | 10% |
| Oferta poza aplikacją z klikalnym linkiem (sprzedaż w ciągu 7 dni od kliknięcia) | 15% | 10% |

\* Program dla małych firm (do 1 mln USD rocznie) oraz subskrypcje po pierwszym roku [31][33].

- Fakt: wybraną kombinację metod płatności trzeba utrzymać we wszystkich sklepach UE przez 12 miesięcy; aplikacje z alternatywnymi płatnościami obejmują nowe wymagania bezpieczeństwa dzieci [31].
- Fakt: dawna opłata za instalację (Core Technology Fee) została zastąpiona prowizją 5% od transakcji cyfrowych w aplikacjach dystrybuowanych poza App Store [32].

**Apple, poza UE**

- Fakt: odblokowanie funkcji w aplikacji wymaga zakupu w aplikacji (wytyczna 3.1.1); program dla małych firm daje 15% [34][33]. Standardowa stawka 30% poza UE: (?) nie potwierdzałem na stronie Apple w tej sesji.
- Fakt (USA): przyciski i linki do zewnętrznych płatności są dozwolone w sklepie amerykańskim bez specjalnego uprawnienia [34]. Sąd Najwyższy USA 30 czerwca 2026 r. zgodził się rozpatrzyć apelację Apple w sprawie Epic; rozprawa w kadencji rozpoczętej w październiku 2026 r. [35]. Według serwisu branżowego obecnie Apple nie pobiera prowizji od takich linków w USA, a proponowana opłata nie została zatwierdzona przez sąd [36] (źródło wtórne).

**Google Play** (od 30 czerwca 2026 r. w EOG, Wielkiej Brytanii i USA) [37][38]:

- Fakt: opłata serwisowa 10% od pierwszego 1 mln USD rocznie i 10% od subskrypcji odnawialnych, niezależnie od metody płatności. Jeśli używasz rozliczeń Google Play, dochodzi 5% opłaty rozliczeniowej. Przy alternatywnych rozliczeniach lub zewnętrznych linkach opłata rozliczeniowa nie obowiązuje.

**Płatności w czystej PWA**

- Interpretacja: PWA poza sklepami nie podlega prowizjom sklepów; płacisz tylko operatorowi płatności (stawek operatorów nie sprawdzałem (?)). Ceną jest brak sklepu jako kanału dotarcia i zaufania.
- Interpretacja: dla małej firmy w UE różnica między siecią a sklepem to dziś ok. 10–15 punktów procentowych, a nie 30. To mniejszy argument przeciw sklepom niż kilka lat temu.

### 3.2 Odkrywalność i wejście do sklepów

- Fakt: Apple odrzuca aplikacje, które są tylko „przepakowaną stroną internetową” (wytyczna 4.2); aplikacje oparte na WebView są akceptowane, jeśli dają coś ponad stronę w Safari [43] (źródło wtórne cytujące wytyczne).
- Fakt: nowe konta osobiste w Google Play muszą przeprowadzić zamknięty test z co najmniej 12 testerami przez 14 dni [42].
- Fakt: PWA można umieścić w Google Play jako Trusted Web Activity; taka aplikacja jest renderowana przez przeglądarkę użytkownika (zwykle Chrome), nie przez wbudowany WebView [54].
- Luka: nie znalazłem aktualnych, pierwotnych danych liczbowych o tym, ile instalacji pochodzi z wyszukiwania w sklepach. Twierdzenie „rodzice szukają aplikacji w sklepie, nie w sieci” traktuję jako rozsądne założenie, nie fakt (?).

### 3.3 Powiadomienia push w PWA na iOS

- Fakt: Web Push działa na iOS od 16.4 **tylko dla aplikacji dodanych do ekranu początkowego**; prośba o zgodę musi być odpowiedzią na bezpośrednie działanie użytkownika (np. przycisk) [39].
- Fakt: iOS 18.4 (marzec 2025) dodał Declarative Web Push (powiadomienia bez kodu w service workerze) [72][73]; w iOS 26 każda strona dodana do ekranu początkowego domyślnie otwiera się jako aplikacja [28].
- Fakt: w lutym 2024 r. Apple zapowiedziało usunięcie aplikacji webowych z ekranu początkowego w UE i wycofało się z tego [40] (źródło wtórne).
- Interpretacja: push w PWA technicznie działa, ale lejek jest długi: użytkownik musi sam przejść przez „Udostępnij → Dodaj do ekranu początkowego”, potem jeszcze zgodzić się na powiadomienia. Dla przypomnień o ćwiczeniu, które są kluczowe dla nawyku, to duża strata konwersji względem aplikacji ze sklepu.

### 3.4 Dzieci

- Fakt (Apple, wytyczna 1.3): aplikacje w kategorii Kids nie mogą zawierać linków wychodzących, okazji zakupowych ani innych rozpraszaczy poza obszarem za „bramką rodzicielską”; nie mogą wysyłać danych osobowych ani danych urządzenia stronom trzecim; nie powinny zawierać zewnętrznej analityki ani reklam (wąskie wyjątki). Po wejściu do kategorii trzeba spełniać te wymogi także w kolejnych aktualizacjach [34].
- Fakt (Google): aplikacje kierowane do dzieci podlegają zasadom Families; grupę docelową deklaruje się w konsoli, a Google może ją zweryfikować samodzielnie [41].
- Interpretacja: kategoria Kids jest **dobrowolna**. Można być aplikacją edukacyjną dla rodzin bez niej, ale wtedy nie wolno sugerować, że to aplikacja „dla dzieci” w rozumieniu sklepu. Decyzja wpływa na analitykę, płatności i logowanie, więc warto podjąć ją przed wyborem bibliotek. PWA nie podlega zasadom sklepów, ale nadal podlega prawu o danych dzieci (RODO); to nie jest porada prawna.

---

## 4. Ścieżki pośrednie

| Ścieżka | Czy użyje obecnego kodu React? | Skąd dźwięk? | Uwagi |
|---|---|---|---|
| **Capacitor** | Tak, w całości (aplikacja działa w WebView) | Domyślnie Web Audio w WKWebView / Android WebView; można dopisać wtyczkę natywną | Dokumentacja wprost zachęca do pisania własnego kodu Swift [44] |
| **Trusted Web Activity** (tylko Android) | Tak, w całości | Chrome użytkownika, jak w PWA | Najtańsze wejście do Google Play [54] |
| **Expo / React Native** | Logika TypeScript tak; interfejs trzeba przepisać. Expo pozwala osadzać komponenty webowe dyrektywą `'use dom'` i migrować stopniowo [52] | Moduły natywne, np. react-native-audio-api (API zgodne z Web Audio, nagrywanie z wywołaniem zwrotnym na surowych buforach) [50] | Gotowy przykład stroika z AVAudioEngine + Oboe [51] |
| **Flutter** | Nie (inny język, Dart) (?) | Wtyczki niskiego poziomu, np. flutter_soloud / flutter_recorder [55] | Oznacza przepisanie całości |
| **Tauri mobile** | Tak (WebView) | Systemowy WebView, czyli ten sam stos co w Capacitorze [53] | Mniejszy ekosystem wtyczek mobilnych (Interpretacja) |

**Ważne ostrzeżenia dla Capacitora**

- Fakt (jedno źródło, blog dewelopera z 2026 r.): w aplikacji Capacitor na iOS `getUserMedia` działało, ale `AnalyserNode` zwracał samą ciszę; autorzy napisali własną wtyczkę na AVAudioEngine i udostępnili ją [46][47]. Nie potwierdziłem tego w źródle WebKit, więc traktuj jako **ryzyko do sprawdzenia w pierwszym dniu**, nie pewnik (?).
- Fakt: w WKWebView iOS „szybko zapomina” zgody na mikrofon i pyta ponownie (zgłoszenie Capacitora z 2022 r.) [45]. Od iOS 15 aplikacja natywna może sama zatwierdzać żądanie strony, więc zostaje tylko jednorazowa zgoda systemowa (?) [70] (znane mi z nagłówka dokumentacji, nie czytałem całości).
- Fakt: istnieją gotowe wtyczki Capacitora do powiadomień push [48] i do subskrypcji przez StoreKit / Google Play Billing (RevenueCat) [49].
- Interpretacja: Capacitor rozwiązuje sklepy, push, płatności i zgodę na mikrofon bez przepisywania. **Sam z siebie nie poprawia dźwięku**, bo to dalej silnik WebKit. Dźwięk poprawia dopiero natywna wtyczka: ok. kilkuset linii Swift (AVAudioEngine) i Kotlin/C++ (Oboe), która przechwytuje mikrofon, odtwarza metronom i podkład na tym samym zegarze próbek i wysyła do JavaScript gotowe zdarzenia (czas nuty, wysokość). Zespół bez doświadczenia w Swift może to zlecić agentom AI, ale musi umieć to testować na urządzeniach.

**Czego używa konkurencja**

- Yousician: ogłoszenie o pracę opisuje kod natywny w nowoczesnym C++ z częściami platformowymi w Javie i Objective-C oraz kod zarządzany w C#; znajomość Unity jest atutem [56]. Interpretacja: Unity plus własny silnik audio w C++.
- Simply Piano: menu w natywnych frameworkach (UIKit, Android SDK), część „gry” na silnikach 2D (Sparrow na iOS, libgdx na Androidzie); świadomie odrzucili rozwiązania wieloplatformowe m.in. z powodu wydajności [57]. Rozpoznawanie dźwięku to własny silnik uczenia głębokiego działający na urządzeniu [58] (z nagłówka wyszukiwarki; artykuły z ok. 2018 r. (?)).
- Tonestro: C# z Xamarin / Xamarin.Forms, przejście na .NET MAUI; backend .NET Core [59].
- Flowkey: dostępny w sieci, na iOS i Androidzie [61]; firma utrzymuje otwartą implementację UIKit w Swifcie dla Androida [60]. Interpretacja: aplikacje mobilne pisane w Swifcie na obie platformy plus osobna wersja webowa.
- Interpretacja: żadna z czterech firm nie polega wyłącznie na PWA, a co najmniej dwie mają własny natywny silnik audio. Jedna (Flowkey) pokazuje, że wersja webowa może istnieć obok.

---

## 5. Rekomendacja i kryteria decyzji

### 5.1 Jaka dokładność jest potrzebna (uzasadnienie progów)

- Fakt: ledwo zauważalna różnica w regularnym ciągu dźwięków to ok. 6 ms dla odstępów krótszych niż ok. 240 ms i ok. 2,5% odstępu dla dłuższych; wykształcenie muzyczne nie zmieniało wyniku [62].
- Wyliczenie: przy 60 BPM ćwierćnuta trwa 1000 ms (2,5% = 25 ms). Przy 120 BPM ćwierćnuta to 500 ms (12,5 ms), ósemka 250 ms (ok. 6 ms), szesnastka 125 ms (ok. 6 ms).
- Fakt (punkt odniesienia z gier rytmicznych): w grze Quaver standardowe okna ocen to ±18 ms („Marvelous”), ±43 ms („Perfect”), ±76 ms („Great”) [64].
- Interpretacja: aplikacja ucząca początkujących nie musi być dokładniejsza niż ludzkie ucho, ale jej **błąd pomiaru musi być wyraźnie mniejszy niż okno oceny**. Jeśli „dobrze” ma znaczyć ±40 ms, błąd pomiaru (po odjęciu stałego opóźnienia) powinien mieć odchylenie standardowe najwyżej 10 ms. Przy 20 ms i więcej aplikacja zacznie karać za własne błędy, co już zaobserwowaliście.

### 5.2 Drzewo decyzji

1. **Zmierz PWA** protokołem z sekcji 6 (ok. 1–2 tygodnie).
2. Jeśli testy A i B przechodzą na iPhonie i 2 z 3 Androidów: **dźwięk zostaje w Web Audio**. Opakuj w Capacitor (iOS) i TWA lub Capacitor (Android) dla sklepów, push, płatności i trwałej zgody na mikrofon. Powtórz testy A i B w powłoce Capacitora, bo WKWebView może zachowywać się inaczej niż Safari [46].
3. Jeśli testy A lub B nie przechodzą, albo test w powłoce Capacitora wypada gorzej: **Capacitor + natywna wtyczka audio**. Interfejs React zostaje.
4. **Pełna natywność lub silnik w C++** tylko gdy: (a) multiplayer na żywo staje się główną funkcją, albo (b) polifoniczny ML w czasie rzeczywistym okazuje się niewykonalny w WebView, albo (c) wtyczka z punktu 3 rozrasta się do większości produktu.

**Czego nie robić**: nie przepisywać na Flutter ani React Native „na zapas”. To koszt przepisania interfejsu bez gwarancji lepszego dźwięku, bo dźwięk i tak zależy od modułu natywnego (Interpretacja).

### 5.3 Jak planowane funkcje mapują się na warianty (Interpretacja, oparta na faktach z sekcji 1–4)

| Funkcja | PWA | Capacitor (Web Audio) | Capacitor + wtyczka audio | Natywna |
|---|---|---|---|---|
| Rytm i melodia, jeden głos | Do zmierzenia | Do zmierzenia | Tak | Tak |
| Podkład podczas nagrywania | Ryzyko: głośność i trasa na iOS [5][6] | To samo ryzyko | Tak | Tak |
| Polifonia (pianino, gitara) | Ocena po frazie; na żywo wątpliwe [30] | Jak PWA | Lepsze szanse | Najlepsze szanse |
| Zapis nutowy | Tak (np. OpenSheetMusicDisplay renderuje MusicXML w przeglądarce [68]) | Tak | Tak | Trzeba osadzić WebView lub inną bibliotekę |
| Przypomnienia push | Tylko po dodaniu do ekranu [39] | Tak [48] | Tak | Tak |
| Subskrypcje | Operator płatności, bez prowizji sklepu | IAP lub alternatywy [31][37][49] | To samo | To samo |
| Dzieci | Poza sklepem; zgoda na mikrofon przy każdym starcie [2] | Zasady sklepów [34][41] | To samo | To samo |
| Zespół online na żywo | Nierealne | Nierealne | Bardzo trudne | Trudne, wymaga słuchawek przewodowych i dobrej sieci |

**O multiplayerze osobno**

- Fakt: klasyczna granica w literaturze to 25–30 ms opóźnienia w jedną stronę; nowsze badanie pokazuje, że większość muzyków utrzymuje stabilne tempo do ok. 40 ms w jedną stronę (kosztem zwalniania), ale nie przy 60 ms [63].
- Interpretacja: w tym budżecie muszą się zmieścić mikrofon, kodowanie, sieć, dekodowanie i głośnik po obu stronach. Skoro same przeglądarki na komputerach mierzono na 39–100 ms round-trip [12], PWA odpada. Warto rozważyć tańsze wersje tej funkcji: granie do wspólnego podkładu z nakładaniem ścieżek po fakcie albo „prawie na żywo” z opóźnieniem o cały takt. To decyzja produktowa, nie techniczna.

---

## 6. Protokół testów na prawdziwych urządzeniach

**Urządzenia (minimum):** 3 iPhone’y (najstarszy wspierany, średni, nowy; przynajmniej jeden z najnowszym iOS) i 3 Androidy (Pixel, Samsung ze średniej półki, tani telefon innej marki).

**Konfiguracje:** (1) karta Safari / Chrome, (2) PWA zainstalowana na ekranie początkowym, (3) ta sama aplikacja w pustej powłoce Capacitora. **Trasy dźwięku:** głośnik + wbudowany mikrofon, słuchawki przewodowe, słuchawki Bluetooth.

**Zasada pomiaru:** wszystkie czasy liczyć w numerach próbek w AudioWorklet, nigdy z `performance.now()`. Ustawić `echoCancellation`, `noiseSuppression`, `autoGainControl` na `false` i zapisać, co zwraca `track.getSettings()`.

| Test | Co robimy | Zaliczone | Warunkowo | Niezaliczone |
|---|---|---|---|---|
| **A. Pętla zwrotna** | Odtworzyć 100 kliknięć lub „ćwierknięć” w znanych próbkach, nagrać mikrofonem, znaleźć przesunięcie korelacją krzyżową (jak w [12][67]). Powtórzyć w 5 świeżych uruchomieniach, po zablokowaniu i odblokowaniu ekranu, po podłączeniu słuchawek | Odch. std. w sesji ≤ 5 ms; mediana między sesjami różni się ≤ 10 ms | Odch. std. ≤ 10 ms; mediana skacze, ale jest stabilna w sesji (wtedy kalibracja na starcie każdej sesji) | Odch. std. > 10 ms lub skoki > 20 ms w trakcie sesji |
| **B. Rytm z wzorcem** | Z drugiego urządzenia odtworzyć nagrany klarnet o znanych czasach nut: ćwierćnuty, ósemki i szesnastki przy 60, 90, 120 BPM (po 100 nut). Porównać wykryty początek nuty z prawdziwym, po odjęciu mediany | Odch. std. błędu ≤ 10 ms i 95% nut w ±20 ms | Odch. std. 10–20 ms (wystarczy dla początkujących przy oknie ±50 ms; słabe dla szesnastek) | Odch. std. > 20 ms lub 5% nut poza ±40 ms |
| **C. Przetwarzanie sygnału** | Długi dźwięk o stałej głośności plus metronom z głośnika. Sprawdzić, czy poziom nie „pompuje” (AGC), czy metronom nie jest wycinany, czy wysokość zgadza się ze stroikiem wzorcowym | Brak pompowania; błąd wysokości ≤ 10 centów | Lekkie pompowanie bez wpływu na wykrywanie nut | Znikające ciche nuty lub fałszywe nuty |
| **D. Podkład** | Podkład z głośnika telefonu podczas gry; potem to samo ze słuchawkami przewodowymi | Fałszywie wykryte nuty < 2% | 2–5% (wymagać słuchawek) | > 5% także ze słuchawkami |
| **E. Cykl życia** | 10 zimnych startów zainstalowanej PWA: ile razy pojawia się pytanie o mikrofon. 30 s w tle i powrót. Połączenie telefoniczne w trakcie. Przełącznik wyciszenia. Gdzie i jak głośno gra podkład przy włączonym mikrofonie | Pytanie 0–1 raz; powrót bez przeładowania; podkład słyszalny z głośnika | Wymaga ponownego dotknięcia „start” | Pytanie przy każdym starcie; cisza lub słuchawka do rozmów |
| **F. Bluetooth** | Test A i B przez AirPods i tanie słuchawki | (nie oczekuję zaliczenia) | Stabilne w sesji: kalibracja i ostrzeżenie | Niestabilne: wykrywać i blokować ocenę rytmu |
| **G. Wydajność** | 5 minut ciągłej analizy na najstarszym urządzeniu; liczyć przerwy w dźwięku | 0 przerw | 1–2 przerwy | Więcej |

**Jak czytać wyniki**

- A i B zaliczone we wszystkich trzech konfiguracjach → zostajecie przy Web Audio (krok 2 drzewa decyzji).
- A zaliczone, B nie → problem leży w wykrywaniu początku nuty, a nie w platformie. Poprawiać algorytm (krótszy skok okna analizy, osobny detektor początku nuty), nie przechodzić na natywność.
- A niezaliczone tylko w powłoce Capacitora albo E niezaliczone w PWA → Capacitor z wtyczką audio (krok 3).
- A niezaliczone wszędzie na Androidzie → rozważyć wtyczkę Oboe tylko dla Androida albo ograniczyć listę wspieranych telefonów.

**Uwaga o progach:** progi to moja propozycja (Interpretacja) wyprowadzona z [62] i [64]; nie pochodzą z żadnej normy. Warto je skorygować po pierwszych testach z prawdziwymi uczniami.

---

## 7. Czego nie udało się ustalić

- Brak opublikowanych pomiarów round-trip i jittera dla Safari na iPhonie i Chrome na Androidzie.
- Brak świeżych (2025–2026) tabel opóźnień natywnych dla konkretnych modeli telefonów.
- Stan błędów WebKit [1][9] w iOS 26/27 nieznany; zgłoszenia o zgodzie na mikrofon [2][3] są świeże, ale bez odpowiedzi Apple w obejrzanej treści.
- Doniesienie o „cichym” Web Audio w WKWebView [46] pochodzi z jednego źródła.
- Stos technologiczny konkurencji znam z ogłoszeń o pracę i starszych wpisów; może być nieaktualny.
- Stawki operatorów płatności webowych i dokładne zasady rozliczeń dla TWA w Google Play nie były sprawdzane.
- Nie czytałem pełnych tekstów umów Apple i Google, tylko strony pomocy. Przed decyzją o płatnościach ktoś powinien przeczytać aktualne warunki.

---

## 8. Słowniczek

- **PWA**: strona internetowa, którą można zainstalować na telefonie jak aplikację.
- **getUserMedia**: funkcja przeglądarki dająca dostęp do mikrofonu.
- **Web Audio / AudioContext**: system przeglądarki do odtwarzania i analizy dźwięku.
- **AudioWorklet**: kod działający w osobnym wątku audio przeglądarki, z dokładnym licznikiem próbek.
- **Opóźnienie round-trip**: czas od wysłania dźwięku do głośnika do odebrania go z powrotem przez mikrofon.
- **Jitter**: zmienność opóźnienia między kolejnymi pomiarami.
- **AGC**: automatyczna regulacja głośności mikrofonu.
- **WebView / WKWebView**: przeglądarka wbudowana w aplikację natywną.
- **Capacitor**: narzędzie pakujące aplikację webową w natywną powłokę z dostępem do wtyczek natywnych.
- **AVAudioEngine, Oboe/AAudio**: natywne systemy dźwięku na iOS i Androidzie.
- **IAP**: zakup w aplikacji przez system płatności sklepu.
- **TWA**: sposób umieszczenia PWA w Google Play, w którym treść wyświetla Chrome.
- **BPM**: uderzenia na minutę (tempo).

---

## Źródła

Wszystkie obejrzane 2026-12-06.

- [1] WebKit Bugzilla 179411, „getUserMedia echoCancellation constraint has no affect” — https://bugs.webkit.org/show_bug.cgi?id=179411
- [2] WebKit Bugzilla 327237, zgoda na kamerę/mikrofon przy każdym uruchomieniu aplikacji z ekranu początkowego — https://bugs.webkit.org/show_bug.cgi?id=327237
- [3] WebKit Bugzilla 280394, „Persist permissions for getUserMedia” — https://bugs.webkit.org/show_bug.cgi?id=280394
- [4] MDN, Audio Session API — https://developer.mozilla.org/en-US/docs/Web/API/Audio_Session_API
- [5] Sam Eddy, „iOS Safari audio sessions” (blog dewelopera) — https://samueleddy.com/writing/ios-safari-audio-sessions
- [6] Stack Overflow, „iOS Safari lowers audio playback volume when mic is in use” — https://stackoverflow.com/questions/76083738/ios-safari-lowers-audio-playback-volume-when-mic-is-in-use
- [7] caniuse, AudioWorklet — https://caniuse.com/mdn-api_audioworklet
- [8] caniuse, AudioContext.outputLatency — https://caniuse.com/mdn-api_audiocontext_outputlatency
- [9] WebKit Bugzilla 204681, ścieżka audio kończy się po 30 s w tle — https://bugs.webkit.org/show_bug.cgi?id=204681
- [10] Apple Developer Forums, „iOS Audio Lockscreen Problem in PWA” — https://developer.apple.com/forums/thread/762582
- [11] GitHub get-bb/bb, zgłoszenie 5698, mikrofon w WebView wyciszany w tle — https://github.com/get-bb/bb/issues/5698
- [12] Gil Panal, Richard, David, „A Maximum Length Sequence-Based Method for Robust Round-Trip Latency Estimation in online DAWs”, Web Audio Conference 2025 — https://hal.science/hal-05154354v2/file/Gil_Richard_David_MLS_Based_Roundtrip_Latency_Reviewed.pdf
- [13] WebKit Bugzilla 216425, obsługa AudioContextOptions.sampleRate (znane z nagłówka wyszukiwarki) — https://bugs.webkit.org/show_bug.cgi?id=216425
- [14] Chromium 40103372, „WebAudio high latency on Android” — https://issues.chromium.org/issues/40103372
- [15] Chromium 459258398, pogorszona jakość nagrań w Chrome na Androidzie od 142 — https://issues.chromium.org/issues/459258398
- [16] Android Developers, „Audio latency” — https://developer.android.com/ndk/guides/audio/audio-latency
- [17] Android Developers Blog, „An update on Android's audio latency” (2021) — https://android-developers.googleblog.com/2021/03/an-update-on-androids-audio-latency.html
- [18] Apple, setPreferredIOBufferDuration — https://developer.apple.com/documentation/avfaudio/avaudiosession/setpreferrediobufferduration(_:)
- [18a] Apple, AVAudioSession.outputLatency (znane z nagłówka wyszukiwarki) — https://developer.apple.com/documentation/avfoundation/avaudiosession/1616500-outputlatency
- [19] Apple, tryb sesji „measurement” — https://developer.apple.com/documentation/avfaudio/avaudiosession/mode-swift.struct/measurement
- [20] Apple, setVoiceProcessingEnabled — https://developer.apple.com/documentation/avfaudio/avaudioionode/setvoiceprocessingenabled(_:)
- [21] Superpowered, dane o opóźnieniach zgłaszane przez użytkowników — https://superpowered.com/latency
- [22] Apple Developer Forums, opóźnienie AirPods różni się od przewidywanego — https://developer.apple.com/forums/thread/679274
- [23] musevv, „How I solved Bluetooth audio latency on iOS” (blog dewelopera, 2026-07-08) — https://www.musevv.com/blog/how-i-solved-bluetooth-audio-latency-on-ios.html
- [24] Apple, bluetoothHighQualityRecording — https://developer.apple.com/documentation/avfaudio/avaudiosession/categoryoptions-swift.struct/bluetoothhighqualityrecording
- [25] Hugging Face, CREPE-pitch-LiteRT — https://huggingface.co/litert-community/CREPE-pitch-LiteRT
- [26] npm, @spotify/basic-pitch — https://www.npmjs.com/package/@spotify/basic-pitch
- [27] npm, onnxruntime-web (tabela zgodności) — https://www.npmjs.com/package/onnxruntime-web
- [28] WebKit, „WebKit Features in Safari 26.0” — https://webkit.org/blog/17333/webkit-features-in-safari-26-0/
- [29] GitHub microsoft/onnxruntime, zgłoszenie 27584 (znane z tytułu) — https://github.com/microsoft/onnxruntime/issues/27584
- [30] zz85, „Audio → MIDI transcription for the browser”, opracowanie z 2026-10-17 (źródło wtórne) — https://zz85.github.io/midiviz/transcription/research/01_audio_to_midi.html
- [31] Apple, „Payment options on the App Store in the EU” — https://developer.apple.com/support/payment-options-on-the-app-store-in-the-eu
- [32] Apple, „Changes for apps in the European Union” — https://developer.apple.com/support/dma-and-apps-in-the-eu
- [33] Apple, App Store Small Business Program — https://developer.apple.com/app-store/small-business-program/
- [34] Apple, App Review Guidelines (1.3, 3.1.1, 3.1.3) — https://developer.apple.com/app-store/review/guidelines/
- [35] Reuters, Sąd Najwyższy USA rozpatrzy apelację Apple (2026-06-30) — https://www.reuters.com/world/us-supreme-court-hear-apple-appeal-contempt-epic-games-lawsuit-2026-06-30/
- [36] AppSubmit, „US external purchase links” (źródło wtórne) — https://appsubmit.io/blog/us-external-purchase-links-october-2026
- [37] Google Play Console Help, „Understanding Google Play's lower service fees” — https://support.google.com/googleplay/android-developer/answer/16954621?hl=en
- [38] Android Developers Blog, „Expanded billing choice and lower fees on Google Play” — https://developer.android.com/blog/posts/expanded-billing-choice-and-lower-fees-on-google-play
- [39] WebKit, „Web Push for Web Apps on iOS and iPadOS” — https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/
- [40] OpenPWA, „PWAs on iOS by version” (źródło wtórne) — https://openpwa.net/reference/platforms/ios-by-version/
- [41] Google Play Console Help, Families Policies — https://support.google.com/googleplay/android-developer/answer/9893335?hl=en
- [42] Google Play Console Help, wymagania testów dla nowych kont osobistych (znane z nagłówka wyszukiwarki) — https://support.google.com/googleplay/android-developer/answer/14151465?hl=en
- [43] MobiLoud, o wytycznej 4.2 (źródło wtórne cytujące wytyczne Apple) — https://www.mobiloud.com/blog/app-store-review-guidelines-webview-wrapper/
- [44] Capacitor, „Custom Native iOS Code” (znane z nagłówka wyszukiwarki) — https://capacitorjs.com/docs/ios/custom-code
- [45] GitHub ionic-team/capacitor, zgłoszenie 5485 — https://github.com/ionic-team/capacitor/issues/5485
- [46] DEV Community, „How We Solved iOS Audio Analysis for Breathwork Biofeedback” — https://dev.to/felix_zeller_6f3c43a7513f/how-we-solved-ios-audio-analysis-for-breathwork-biofeedback-5lo
- [47] GitHub shiihaa-app/capacitor-audio-analysis — https://github.com/shiihaa-app/capacitor-audio-analysis
- [48] Capacitor, Push Notifications API (znane z nagłówka wyszukiwarki) — https://capacitorjs.com/docs/apis/push-notifications
- [49] RevenueCat, instalacja dla Capacitora (znane z nagłówka wyszukiwarki) — https://www.revenuecat.com/docs/getting-started/installation/capacitor
- [50] Software Mansion, React Native Audio API, AudioRecorder — https://docs.swmansion.com/react-native-audio-api/docs/next/inputs/audio-recorder
- [51] GitHub denizyesilirmak/react-native-tuner-engine — https://github.com/denizyesilirmak/react-native-tuner-engine
- [52] Expo, „Using React DOM in Expo native apps” (znane z nagłówka wyszukiwarki) — https://docs.expo.dev/guides/dom-components
- [53] Tauri, „Webview Versions” (znane z nagłówka wyszukiwarki) — https://v2.tauri.app/reference/webview-versions
- [54] progressivewebapps.com, „Trusted Web Activity” (znane z nagłówka wyszukiwarki) — https://progressivewebapps.com/installation/trusted-web-activity
- [55] flutter_soloud, dokumentacja (znane z nagłówka wyszukiwarki) — https://docs.page/alnitak/flutter_soloud_docs/
- [56] Yousician, ogłoszenie „C++ Audio Engineer” — https://jobs.trueventures.com/companies/yousician-2/jobs/62837949-c-audio-engineer
- [57] Simply (JoyTunes), „A look under-the-hood of Simply Piano (Part 1)” — https://medium.com/hellosimply/a-look-under-the-hood-of-simply-piano-part-1-7050d297f611
- [58] Simply (JoyTunes), „A look under-the-hood of Simply Piano (Part 2)” (znane z nagłówka wyszukiwarki; pełna treść nie dała się pobrać) — https://medium.com/hellosimply/a-look-under-the-hood-of-simply-piano-part-2-3ba3cafa1bbf
- [59] tonestro, ogłoszenie „C# Developer” — https://www.tonestro.com/job-software-developer.pdf
- [60] GitHub flowkey/UIKit-cross-platform — https://github.com/flowkey/UIKit-cross-platform
- [61] Geordie Jay (lider techniczny flowkey), CV — https://geordiejay.com
- [62] Friberg, Sundberg, „Time discrimination in a monotonic, isochronous sequence”, JASA 1995 (streszczenie) — https://doi.org/10.1121/1.413218
- [63] „Assessing the Effects of Delay to NMP via Audio Analysis” (PMC) — https://pmc.ncbi.nlm.nih.gov/articles/PMC9791973
- [64] Quaver, dokumentacja rozgrywki (okna ocen) — https://quavergame.com/docs/gameplay
- [65] Android Developers, „Low latency audio” (Oboe; znane z nagłówka wyszukiwarki) — https://developer.android.com/games/sdk/oboe/low-latency-audio
- [66] Chromium 40125311, „Web Audio Round-trip Latency Higher Than Expected” — https://issues.chromium.org/40125311
- [66a] Chromium 40860878, getUserMedia z wyłączoną redukcją echa na Androidzie 13 (znane z tytułu) — https://issues.chromium.org/issues/40860878
- [67] Narzędzia pomiarowe: weblatencytest — https://github.com/gilpanal/weblatencytest/ ; audio.js latency test — https://audio.js.org/util/latency
- [68] OpenSheetMusicDisplay (znane z nagłówka wyszukiwarki) — https://opensheetmusicdisplay.org
- [70] Kemtai, dokumentacja iOS WKWebView (znane z nagłówka wyszukiwarki) — http://docs.kemtai.com/guides/native/ios
- [72] WebKit, „Meet Declarative Web Push” (znane z nagłówka wyszukiwarki) — https://webkit.org/blog/16535/meet-declarative-web-push/
- [73] OpenPWA, „PWAs on iOS and Safari” (źródło wtórne) — https://openpwa.net/reference/platforms/ios-safari/
