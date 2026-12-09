# Tetris on the main page — Plan Brief
Full plan: `context/changes/tetris-na-stronie-glownej/plan.md` · issue text: `change.md` (issue #44, title only)

Skipped: rs-research (Jev unavailable, dry mode; the start shell, routes, entries and tests were read directly), rs-frame (Jev unavailable; the title states an outcome, no cause or fix to test).

## What & why
Issue #44 asks for a simple Tetris game on the main page and gives no further detail. The start screen gets a "Tetris" button that opens a playable game; keyboard and big touch buttons; nothing stored.

## Complexity
LOW — one increment, three phases: a pure rules module, one React screen, and wiring into the existing hash-route shell. No backend, schema, dependency or contract change.

## Key decisions made
| Decision | Choice | Why | Source |
|---|---|---|---|
| Increments | one, three phases | smallest sensible; Area A1 is one logical area (`Areas:` input) | Orchestrator |
| Research / framing | skipped | Jev unavailable (dry mode); outcome stated by title, code read directly | Auto |
| "On the main page" | a fourth start-screen entry opening a `#tetris` screen with "Wróć" | matches the existing Graj/Razem pattern (`src/start/entries.ts:12`, `StartShell.tsx:56-62`); an inline game on the scrolling start screen fights touch scroll and key handling | Auto |
| Rendering | DOM grid, not canvas | jsdom-testable, accessible, no dependency | Auto |
| Rules | 10x20, seven pieces from a 7-bag, simple wall kick, one-piece preview, speed up every 10 lines | smallest set that is a real, playable Tetris | Auto |
| Controls | arrows/Space/P on keyboard plus on-screen buttons (Lewo, Prawo, Obróć, Niżej, Zrzuć) | touch is the app's main use (mobile-first PWA); swipe gestures left out | Auto |
| Score and persistence | per-game "Linie" counter only; no points, high score or storage | ADR 0002 (no rankings or score currency); issue asks for no persistence | Auto |
| Pause | button, P key, auto-pause when the tab is hidden | stops a timer running in the background | Auto |
| Chunking | in the main bundle, not lazy | a few KB, works offline like Graj and Razem | Auto |
| Language | Polish UI texts in `copy.ts` | whole app is Polish | Auto |
| Existing tests asserting three entries | updated to four | the shell test counts entries (`StartShell.test.tsx:52-58`) | Auto |

## Scope
In: `src/tetris/` (rules, screen, copy, tests), `tetris` route, start entry, shell block, route/shell tests, one e2e spec, README line. Out: score/high score/persistence, sound, hold, ghost, swipe, animations, any dependency.

## Increments at a glance
| # | Delivers | Depends on | User-visible | Key risk |
|---|---|---|---|---|
| 1 | Playable Tetris reachable from the start screen | — | yes | touch layout on small phones; timers cleaned up on unmount |

## Phases at a glance
| Phase | Increment | Delivers | Key risk |
|---|---|---|---|
| 1 | 1 | pure rules and tests | rotation/wall-kick edge cases |
| 2 | 1 | screen, controls, copy, tests | timers and key listeners leaking |
| 3 | 1 | route, entry, shell, e2e, README | e2e environment (retry once, then SKIPPED) |

## Open risks & assumptions
- decision-to-verify: the issue says only "on the main page"; read as a start-screen entry opening the game, not an inline widget. Easy to change in `StartShell` if the owner wanted it embedded.

## Success criteria (summary)
`pnpm test`, `pnpm lint && pnpm typecheck`, `pnpm build` and the new e2e spec pass; a human sees "Tetris" on the start screen and can play it on a phone.
