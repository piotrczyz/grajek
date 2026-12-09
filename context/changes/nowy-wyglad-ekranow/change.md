---
change_id: nowy-wyglad-ekranow
title: New visual design of the app screens (stage 1)
status: implementing
created: 2026-12-09
updated: 2026-12-09
archived_at: null
---

## Notes

Implement the new visual design (screen atlas) for the Grajek app.

Requested by: piotr@rocksoft.pl (request mode, no issue).

Design source: `design/grajek-ekrany.html` in this folder (single-file HTML atlas of ~60 screens with CSS tokens and hash routing `#<screen>` / `#<screen>~<n>` for states). It is a visual and behavioural spec only: its prototype JS and inline-string rendering are never copied.

Scope: stage 1 only ("Bieżący zakres aplikacji"): atlas groups Start i postęp, Graj, Sprawdź melodię, Dograj się, Razem, Dziennik, Aplikacja (update banner, offline). Groups "Koncepcja · etap 2/3/4" (Dorosły i grupa, Nuty i oferta, Kursy i twórcy) are out of scope. The app already implements the behaviour: this is a re-skin and restructure of the UI onto the new design, keeping existing logic, copy contracts, storage and tests working (tests adjusted only where markup or labels legitimately change). Tokens go into the Tailwind v4 `@theme` in `src/index.css`.

Hard requirements:
1. No duplication. Increment 1 is the foundation: one shared UI layer in `src/ui/` with an index (tokens, shared components derived from the atlas), evolving existing shared pieces (e.g. `src/graj/Stepper.tsx`, the App shell) instead of copying them. Increment 1 also owns the app shell and anything cross-cutting. Every later screen composes `src/ui` components.
2. Screens decomposed into small presentational components named for what they show; hooks and logic stay where they live.
3. After the foundation, screen increments are split by area, run in parallel, each depending only on increment 1, file-disjoint (tests included), each with an explicit owned-files list. Shared-layer files are edited only by increment 1; an area increment that needs something missing there stops and returns a blocked question.
4. A "Shared component catalogue" in plan.md, mirrored in `src/ui/README.md` by increment 1.
5. Per area, phone-width Playwright screenshots of implemented screens and states compared to the atlas, stored under `.worktrees/_screenshots/` of the main checkout (git-excluded), never committed.

Areas (orchestrator): A1 Shared UI layer; A2 Start and journal; A3 Play and melody; A4 Play along; A5 Together and app.
