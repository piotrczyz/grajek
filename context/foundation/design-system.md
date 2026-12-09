---
name: "Grajek — Plakat, który gra"
description: "System projektowy inspirowany polskim plakatem i Bauhausem: papierowe tło, atramentowe obramowania, twarde cienie offsetowe oraz trio podstawowych barw — cynober, kobalt i żółcień."
---

# Grajek — Plakat, który gra

Ten standard obowiązuje przy każdej zmianie interfejsu Grajka.

## Overview

**Grajek — Plakat, który gra** to śmiały, geometryczny system projektowy łączący estetykę **Bauhausu i neo-brutalistycznego plakatu** z przyjazną obsługą dla młodych i dorosłych muzyków.

Zamiast miękkich gradientów i subtelnych cieni system stawia na **twarde obramowania `2px`–`3px`**, **przesunięte cienie offsetowe (`box-shadow: 0 6px 0 #16141F`)** oraz czyste kształty geometryczne (koła, ćwierćkola, zaokrąglone słupki i pięciolinie z nutami).

## Colors

Paleta opiera się na chłodnym papierze (`poster-paper`), głębokim atramencie (`poster-ink`) oraz trzech podstawowych barwach plakatu:
- **Cynober (`poster-red`):** Główna akcja *Graj*, przycisk *Zagrałem!* i aktywne koło startowe.
- **Kobalt (`poster-blue`):** Tryb *Dograj się*, akcje dołączania oraz oznaczenie rytmu na pięciolinii.
- **Żółcień (`poster-yellow`):** Tryb *Razem*, wyróżnione nuty do akordu, karta metryk *Migawki* i cel tygodnia.
- **Nocny atrament (`poster-dark-surface`):** Tryb skupienia podczas aktywnego grania (*Graj*) i ciemnych sekcji statystyk.

```yaml
colors:
  poster-paper: "#ECEBF3"
  poster-white: "#FFFFFF"
  poster-ink: "#16141F"
  poster-ink-muted: "#55516A"
  poster-ink-subtle: "#8A86A0"
  poster-staff-light: "#D5D3E0"
  poster-dark-surface: "#2A2738"
  poster-dark-muted: "#C9C5DA"
  poster-dark-staff: "#3F3B54"
  poster-red: "#FF4B2B"
  on-poster-red: "#16141F"
  poster-blue: "#2B4BFF"
  on-poster-blue: "#FFFFFF"
  poster-yellow: "#FFC531"
  on-poster-yellow: "#16141F"
```

## Typography

Typografia łączy wyrazisty, zmienny krój **Bricolage Grotesque** (waga `800`) dla dużych akordów, haseł i liczb metryk z przejrzystym **Instrument Sans** (wagi `500`–`700`) dla opisów, etykiet i nawigacji.

```yaml
typography:
  display-chord:
    fontFamily: "Bricolage Grotesque"
    fontSize: 96px
    fontWeight: 800
    lineHeight: 90px
    letterSpacing: -3px
  display-chord-mobile:
    fontFamily: "Bricolage Grotesque"
    fontSize: 32px
    fontWeight: 800
    lineHeight: 34px
    letterSpacing: -1px
  display-hero:
    fontFamily: "Bricolage Grotesque"
    fontSize: 64px
    fontWeight: 800
    lineHeight: 62px
    letterSpacing: -2px
  display-hero-mobile:
    fontFamily: "Bricolage Grotesque"
    fontSize: 32px
    fontWeight: 800
    lineHeight: 34px
    letterSpacing: -1px
  headline-lg-mobile:
    fontFamily: "Bricolage Grotesque"
    fontSize: 28px
    fontWeight: 800
    lineHeight: 32px
    letterSpacing: -0.5px
  headline-md:
    fontFamily: "Bricolage Grotesque"
    fontSize: 22px
    fontWeight: 800
    lineHeight: 26px
    letterSpacing: -0.3px
  title-md:
    fontFamily: "Bricolage Grotesque"
    fontSize: 18px
    fontWeight: 700
    lineHeight: 22px
    letterSpacing: -0.2px
  body-lg:
    fontFamily: "Instrument Sans"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: 0px
  body-md:
    fontFamily: "Instrument Sans"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 20px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Instrument Sans"
    fontSize: 15px
    fontWeight: 700
    lineHeight: 20px
    letterSpacing: 0px
  label-sm:
    fontFamily: "Instrument Sans"
    fontSize: 13px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0px
```

## Layout & Spacing

Wszystkie ekrany projektowane są na płótnie mobilnym `390px` z marginesem `24px` (`page-margin`) i pionowym marginesem `20px`. Odstępy pomiędzy kartami wynoszą `12px`–`14px`, a siatki 2-, 3-, 4-, 7- i 9-kolumnowe obsługują zarówno kafelki trybów, jak i pięciolinię tygodniową oraz nutową.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 12px
  gutter-lg: 16px
  gutter-xl: 24px
  page-margin: 24px
```

## Elevation & Depth

Głębia jest fizyczna i graficzna: zamiast rozmytych cieni używamy **twardych cieni offsetowych (`0 6px 0 #16141F` lub `0 9px 0 #16141F`)** na przyciskach głównych i kartach trybów oraz wyraźnych obramowań `2px`–`3px` w kolorze atramentu (`poster-ink`).

## Shapes

Karty główne mają zaokrąglenie `24px`–`32px` (`lg` / `xl`), przyciski i pola tekstowe `14px`–`22px` (`DEFAULT` / `md`), a przyciski powrotu, pigułki nut i główny przycisk *Graj* są idealnie okrągłe (`9999px`).

```yaml
rounded:
  sm: 12px
  DEFAULT: 16px
  md: 20px
  lg: 24px
  xl: 32px
  full: 9999px
```

## Motion & Micro-interaction

Przyciski z cieniem offsetowym reagują fizycznym wciśnięciem w dół (`translate-y-1`), skracając cień w `100ms`, co daje wrażenie naciskania prawdziwego klawisza lub przycisku na plakacie.

```yaml
motion:
  state-change:
    duration: 100ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 200ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 140ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

Krótki, bezpośredni, plakatowy język po polsku: *„Twój tydzień brzmi tak”*, *„Teraz gra akord”*, *„Zagrałem!”*, *„Jeden dzień zawsze zostaje na zapas.”* — zero presji i technicznego żargonu.

## Komponenty w Grajku

Główny arkusz wspólnych stylów to [poster.css](../../src/design/poster.css). Importy i mapowanie tokenów na klasy Tailwind są w [index.css](../../src/index.css), a deklaracje fontów w [fonts.css](../../src/design/fonts.css).

| Element | Wspólne style | Przykład w aplikacji |
| --- | --- | --- |
| Akcje i nawigacja | `.poster-action`, `.poster-button`, `.poster-back` | [GrajScreen](../../src/graj/GrajScreen.tsx), [StartScreen](../../src/start/StartScreen.tsx) |
| Karty i kafelki | `.poster-panel`, `.start-tile`, `.poster-summary-feature` | [StartScreen](../../src/start/StartScreen.tsx), [SnapshotCard](../../src/snapshot/SnapshotCard.tsx) |
| Pigułki i nuty | `.poster-profile-pill`, `.snapshot-notes`, `.week-staff` | [StartScreen](../../src/start/StartScreen.tsx), [SnapshotCard](../../src/snapshot/SnapshotCard.tsx), [WeekStaff](../../src/start/WeekStaff.tsx) |
| Typografia | `--poster-display`, `--font-sans` i style nagłówków `.poster-app` | [GrajScreen](../../src/graj/GrajScreen.tsx), [StartScreen](../../src/start/StartScreen.tsx) |

Przy zmianie UI użyj istniejącego komponentu, klasy lub tokenu, jeśli pasuje do danego elementu. Gdy projektu nie da się wyrazić obecnymi stylami, dodaj brakujący wspólny wzorzec w `src/design/` i zaktualizuj ten dokument, jeśli zmienia się standard. Część starszych stylów różni się od specyfikacji, m.in. wartości cieni i czasy animacji. Dla nowych i zmienianych elementów stosuj wartości z tego dokumentu.

## Dwa wyglądy

Grajek ma dwa wyglądy do wyboru w dzienniku (sekcja „Wygląd aplikacji”). **Plakat** (ten dokument) jest wyglądem domyślnym i standardem: brak zapisanego wyboru albo nieznana wartość oznaczają plakat. **Atlas** jest wyglądem alternatywnym; jego katalog komponentów i zasady są w [src/atlas/README.md](../../src/atlas/README.md).

- Wybór działa od razu, bez przeładowania, i jest zapamiętany na urządzeniu (klucz `design` w magazynie `profile`, `src/design-choice/`). `DesignProvider` ustawia też `data-design` na `<html>`, po czym style atlasu są ograniczone do `html[data-design="atlas"]`.
- Logika, teksty, zapis danych i routing są jedne. Każdy ekran zachowuje swój kontener (hooki i handlery), a po ostatnim hooku zwraca widok atlasu, gdy `useDesign()` daje `atlas`; JSX plakatu zostaje bez zmian. Ramę `<main>` obu wyglądów daje `DesignFrame`.
- Wszystkie zasady z tego dokumentu nadal obowiązują przy każdej zmianie plakatu. Zmiana atlasu nie może zmienić wyglądu plakatu.

## Sprawdzenie przed oddaniem zmiany UI

- Porównaj zmieniany widok ze specyfikacją. Sprawdź kolory według ich roli, typografię, odstępy, obramowania, cienie i polskie komunikaty.
- Obejrzyj widok przy szerokości 390 px i na węższym ekranie. Sprawdź czytelność, kontrast, widoczny fokus i stany interakcji, których dotyczy zmiana. Jeżeli zmieniasz animację, sprawdź też `prefers-reduced-motion`.
- W opisie pull requesta podaj, co sprawdzono. Przy widocznej zmianie dołącz zrzut lub nagranie zmienionego widoku.
