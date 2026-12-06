# Grajek — wizja 2 (platforma do nauki gry)

Status: wizja od Piotra, 2026-12-06 (Telegram, grupa KODA: Grajek). Niezweryfikowana. Repo produktu: `piotrczyz/grajek`.

## Wizja (dosłownie)

The goal of the app is to engage young generation in playing an instrument. We need to include the best and well-known techniques in motivation through online and offline world. That should be a combination of both to make a perfect blend.

Features to include:
- scoring board with badges and trophies
- Courses as a marketplace for professional musicians - they can use the platform to make the app more attractive
- Students can enroll for free and we need to find a way to monetise the platform through working methods (research needed)
- The key element is fast feedback for students playing, they need to see their learning progress (verifying tempo, rhythm and melody gives a perfectness score)
- Multiplayer should be a part of the app, where the band can play together - additional paid feature
- Another key element is adding music sheets - we should save them in a format that is easy to store, transpose and make a harmonically second voice
- For solo players wanting to play at home, we can add possibility to add and manage different instruments and playbacks for different music styles

Other requirements:
- do we need a native app for that? Probably yes, but we need a research
- Adding a Hermes account for every player who will be a virtual assistant helping the player to improve their skills

## Sprzeczności z obecnym PRD (`grajek/context/prd/prd.md`, v1, 2026-10-11)

Obecne Non-Goals i ADR 0002 wykluczają wprost: ocenę gry i rozpoznawanie dźwięku, konta, rankingi i funkcje społecznościowe, walutę/nagrody do odblokowania, natywną aplikację, monetyzację. Guardrail: żadne dane identyfikujące dziecko nie opuszczają urządzenia (ADR 0001). `research-motivation.md` uzasadnia to badaniami (Deci/Koestner/Ryan 1999, SDT, wygasanie nowości gamifikacji).

Wizja 2 to pivot: z niekomercyjnego dziennika systematyczności dla dzieci 7–13 lat na komercyjną platformę nauki z oceną gry, marketplace'em i multiplayerem. Wymaga nowego PRD/ADR, nie dopisania funkcji.

## Decyzje Piotra (2026-12-06)

- Obecny Grajek to część wizji 2 (moduł nawyku i motywacji), nie osobny produkt.
- Polegamy na badaniach: jeśli rankingi i nagrody do zdobycia nie służą długoterminowo, wypadają z planu (punkt „scoring board with badges and trophies” podlega `grajek/context/discovery/research-motivation.md` i ADR 0002).
- Źródła master planu: to, co jest w aplikacji + brief powyżej + wyniki researchu.
- Zlecenie: master plan kierujący całą implementacją i rozwojem produktu. Na razie tylko specyfikacja i dokumentacja: nic nie implementujemy ani nie wdrażamy.
- Plan ma zawierać spike'i sprawdzające, czy produkt w tym zestawieniu jest pożądany / czy jest na niego popyt.

## Decyzje Piotra (2026-12-06, wieczór) — kierunek v0.2

- Cel nadrzędny: frajda z grania. Miara sukcesu: przegrane minuty.
- Wspólne granie w dwóch trybach: razem w jednym pokoju (lokalnie) i dogrywanie własnej ścieżki.
- AI od pierwszego etapu, tylko jako raporty i migawki postępu. Bez czatu.
- Ponad szkołę: improwizacja, hobbyści. Aplikacja ma być super prosta, intuicyjna i angażująca od początku.
- Bez ograniczenia wieku; regulamin i prywatność załatwiamy. Konta zakłada dorosły: rodzic dodaje dzieci, nauczyciel dodaje uczniów.
- Dodatkowe narzędzie dla nauczycieli: podgląd postępów uczniów. Na początku za darmo, płatna wersja dopiero po udowodnieniu wartości aplikacji.
- Z Grajkiem można ćwiczyć na każdym instrumencie.
- Marketplace kursów zostaje w planie, nie jako pierwszy priorytet.
- Rekrutacja do testów: szkoła muzyczna i profesjonalni muzycy, przez Piotra.

## Master plan

- `master-plan-v0.2.md` (aktualny szkic do zatwierdzenia).
- `master-plan.md` (wersja 0.1, poprzedni kierunek) i `przeglad-master-planu-v0.1.md` (jego przegląd).

## Research (gotowy 2026-12-06)

- `research-rynek-monetyzacja.md`
- `research-natywna-vs-pwa.md`
- `research-nuty-multiplayer-asystent.md`
