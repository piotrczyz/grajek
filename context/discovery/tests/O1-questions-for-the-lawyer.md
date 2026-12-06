# O1 — Pytania do prawnika

Summary in English: the list of questions for the lawyer of test [O1](O1-legal-consultation.md), in Polish because it is handed to a Polish lawyer. Group A must be answered before the first test in which a child's data reaches a server; group B before stage 2 goes live; group C before stages 3 and 4. The first question is the one the owner put first. Sources: [master-plan-v0.2.md](../wizja-2/master-plan-v0.2.md) sekcje 3 i 10; [research-rynek-monetyzacja.md](../wizja-2/research-rynek-monetyzacja.md) (wiek zgody, dostawcy modeli, dzieci); [ADR 0004](../decisions/0004-adult-created-accounts-and-data-off-device.md). Prawnika i termin wskazuje właściciel produktu (PRD v2, pytanie otwarte 1). Odpowiedzi prawnika to wskazówki, które sprawdza on sam, nie nasze ustalenia.

## O produkcie w trzech zdaniach (do wklejenia prawnikowi)

Grajek to aplikacja w przeglądarce (instalowana na telefonie) dla osób grających na instrumencie, od dzieci po dorosłych hobbystów, bez ograniczenia wieku. Bez konta dane o graniu zostają w telefonie; konto zakłada dorosły (rodzic lub nauczyciel), a dziecko dołącza kodem i nie podaje e-maila. Aplikacja liczy minuty grania z mikrofonu i opisuje, co zagrano; krótkie raporty może pisać model językowy wyłącznie z liczb z sesji, bez imienia i bez nagrania.

## Grupa A: przed pierwszym testem, w którym dane dziecka trafiają na serwer

1. **Czy nauczyciel może dodać ucznia poniżej 16 lat bez zgody rodzica?** Poniżej 16 lat zgodę na przetwarzanie danych daje rodzic, nie nauczyciel. Do sprawdzenia dwa wyjścia: (a) nauczyciel zaprasza, rodzic zatwierdza; (b) szkoła jest administratorem danych na podstawie umowy. Które jest dopuszczalne i co musi zawierać (zgoda, umowa, informacja dla rodzica)?
2. **Kto jest administratorem danych w każdym z układów:** Grajek, nauczyciel prywatny, szkoła muzyczna? Kiedy potrzebna jest umowa powierzenia przetwarzania?
3. **Jak sprawdzić, że konto zakłada dorosły**, a nie dziecko, i jak udokumentować zgodę rodzica? Czy dziecko dołączające kodem od rodzica lub nauczyciela, bez e-maila, wystarcza w tym modelu?
4. **Czy minuty zagrane, tempo, użyte dźwięki i skala są danymi osobowymi**, gdy są powiązane z kontem dziecka? A bez konta, gdy zostają w telefonie?
5. **Czy anonimowy identyfikator urządzenia, pora ćwiczeń i informacja o zapisie danego dnia** (ADR 0001, stan obecny) wymagają zgody rodzica? To pytanie zostało otwarte już w PRD v1.
6. **Nagrania dzieci (dogrywanie):** na jakiej podstawie można je przechowywać na serwerze, komu wolno je odtwarzać (członkowie zespołu, rodzic, nauczyciel), jak długo je trzymać i jak je usuwać na żądanie? Czy głos dziecka wymaga szczególnych środków?
7. **Testy z uczestnikami:** czy do udziału dzieci w testach F1, F3 i N2 wystarcza zgoda rodzica na udział, jakie informacje ma ona zawierać i czy testy z dorosłymi (bez danych dzieci na serwerze) mogą ruszyć od razu?

## Grupa B: przed uruchomieniem etapu 2 (konta, narzędzie nauczyciela, biblioteka nagrań)

8. **Regulamin i polityka prywatności:** co muszą zawierać dla aplikacji bez limitu wieku, w tym język zrozumiały dla dzieci i obowiązek informacyjny wobec rodziców?
9. **Mapa danych dla czterech celów** (lokalny opis grania, raport pisany przez model, nagranie do dogrywania, widok rodzica i nauczyciela): czy układ „co wychodzi z urządzenia, do kogo, na jak długo, jak usunąć” jest wystarczający i czego brakuje? Czy potrzebna jest ocena skutków dla ochrony danych oraz rejestr czynności przetwarzania?
10. **Raporty pisane przez model:** czy przekazanie samych liczb z sesji (bez imienia, nagrania i tekstu) dostawcy spoza Unii jest przetwarzaniem danych osobowych? Jakie warunki musi spełnić dostawca, skoro warunki jednego z nich wykluczają aplikacje, z których mogą korzystać osoby poniżej 18 lat? Jak oznaczać raport jako napisany przez program?
11. **Zespoły i klasy zamknięte:** czy zamknięta grupa założona przez dorosłego, bez profili publicznych i bez wiadomości między dziećmi, spełnia wymagania ochrony małoletnich, czy potrzebne są dodatkowe zabezpieczenia?
12. **Wytyczne dotyczące projektowania perswazyjnego i serii** (Komisja Europejska, wspomniane w raporcie rynkowym): czy zasady produktu (bez rankingów, bez serii, które się zerują) wystarczają?

## Grupa C: prawa autorskie i późniejsze etapy

13. **Czy same pochody akordów są w Polsce wolne od praw autorskich?** Od tego zależy, czy podkłady z akordów zmniejszają problem praw do repertuaru. Wymaga potwierdzenia prawnego.
14. **Repertuar na start:** melodie z domeny publicznej i własne aranżacje właściciela. Jak sprawdzać status opracowań i edycji nut? Czy trzeba zapytać ZAiKS i wydawców o nuty w aplikacji?
15. **Ścieżki do dogrywania nagrane przez muzyków i nauczycieli:** jaką licencję i jaką zgodę trzeba mieć na ich użycie w aplikacji, także gdy później będą sprzedawane?
16. **Sklepy z aplikacjami (etap 3):** wymagania sklepów dla aplikacji dla dzieci i zasady płatności; kiedy dziecko może kupować i kto za nie decyduje?
17. **Marketplace (etap 4):** umowy z twórcami kursów, odpowiedzialność platformy, podatki i rozliczenia; wejście na inne rynki.
