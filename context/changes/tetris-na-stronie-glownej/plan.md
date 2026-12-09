# Tetris on the main page — Implementation Plan

## Overview
A simple, playable Tetris game for Grajek. The main (start) screen gets a fourth big entry, "Tetris", that opens a game screen behind a new `#tetris` hash route, with a "Wróć" button back. The game has the classic seven pieces, keyboard controls and large on-screen touch buttons. Nothing is saved, no backend, no new dependency.

## Current State Analysis
- The main page is `StartScreen`, a list of big buttons built from `ENTRIES` (`src/start/entries.ts:12-16`); an entry with a `route` is enabled, `route: null` shows "wkrótce".
- Routing is hash based and tiny: `Route` union, `parseRoute`, `routeHash` (`src/start/route.ts:4-27`). `StartShell` switches between Graj, Razem and the start screen inside one `<main>` with a safe-area wrapper (`src/start/StartShell.tsx:46-66`), and each feature screen takes an `onBack` prop (`StartShell.tsx:56,60`).
- Feature code lives in its own folder with `copy.ts` (Polish texts), a screen component and an `index.ts` (e.g. `src/together/index.ts`). All user text is Polish.
- `StartShell.test.tsx:52-58` asserts exactly three entries and exactly one "wkrótce"; `route.test.ts:4-26` is the table of known hashes; `e2e/graj.spec.ts:90-93` only checks entries by name (unaffected by a fourth entry).
- ADR 0002 (`context/discovery/decisions/0002-grywalizacja-bez-waluty-i-rankingow.md`): no points shop, rankings or streaks; any new game element is checked against it. Hence: no persisted score, no high-score list; only a per-game "Linie" counter.
- Tests: Vitest + Testing Library (jsdom, `src/test/setup.ts`), Playwright e2e against `vite preview` (`playwright.config.ts:3-25`, mobile Chromium Pixel 7).

## Desired End State
On the start screen the player sees "Tetris" below "Razem", taps it, and a 10x20 board starts dropping pieces. They can move, rotate, soft-drop and hard-drop with the keyboard or with big on-screen buttons, clear lines (counter and speed rise), pause, and start a new game after "Koniec gry". "Wróć" returns to the start screen. Reload on `#tetris` keeps the game screen (a new game).

### Key discoveries
- `StartShell` already hosts feature screens as `route === ... ? <Screen onBack=... />` blocks (`src/start/StartShell.tsx:56-62`), so the game is one more block.
- `Route`/`routeHash` are generic: adding `'tetris'` to the union and one `case` is enough (`src/start/route.ts:4,13-19,25-27`).
- Entries are data (`src/start/entries.ts:12`): one new line adds the button, its hint and route.

## What we're NOT doing
- No score, high score, ranking, name entry or any persistence (ADR 0002; no IndexedDB, no localStorage, no backend).
- No sound, no hold piece, no next-piece queue beyond one preview, no ghost piece, no swipe gestures, no animations of line clears.
- No dependency, no canvas, no lazy chunk, no service worker or manifest change.
- The practice log, Graj, Razem and the spike route are untouched.

## Implementation Approach
Three layers, each testable on its own:
1. A pure game module (`src/tetris/game.ts`): immutable state (board of rows, active piece, next piece, lines, status) and pure functions (`newGame(rng)`, `move`, `rotate`, `softDrop`, `hardDrop`, `tick`, `togglePause`) with an injectable random source (7-bag) so tests are deterministic.
2. A React screen (`src/tetris/TetrisScreen.tsx`): holds the state in a reducer, drives gravity with a timer whose interval shortens with the line count, listens for keys, and renders the board as a CSS grid of cells (DOM, not canvas: testable in jsdom, accessible, no extra deps).
3. Wiring: route, entry, shell block, tests, README.

Rendering as DOM beat canvas because jsdom has no canvas and a 10x20 grid re-rendered a few times per second is trivial. A 7-bag beat plain random for fairness at no cost. Staying a start-screen entry beat embedding the live game inside `StartScreen`: embedding fights the page's vertical scroll with touch input and key handling, and breaks the app's one-screen-per-feature pattern.

## Increments
| # | Name | Phases | Depends on | User-visible | Status | PR |
|---|---|---|---|---|---|---|
| 1 | Tetris game on the main page | 1-3 | — | yes | in-progress | — |

## Critical Implementation Details
- **Timing and lifecycle**: gravity uses one `setTimeout` chain (or an interval re-created when the speed level changes) cleared on unmount, on pause and on game over. The game pauses on `visibilitychange` to hidden. No timer runs while paused or over.
- **Keyboard**: handle keys on `window` while the screen is mounted, `preventDefault` for arrows and Space so the page does not scroll; ignore auto-repeat for rotate and hard drop only.
- **Touch**: buttons are at least 3.5rem tall (matches `min-h-14` used across the app), `touch-action: manipulation` to avoid double-tap zoom; the board area itself must not scroll the page while playing.
- **Speed**: level = floor(lines / 10); drop interval from 800 ms down to a floor of 100 ms.

## Phase 1: Game logic
### Overview
Pure, dependency-free Tetris rules.

### Required changes
#### 1. Game module
- **File**: `src/tetris/game.ts`
- **Goal**: all rules in pure functions so the UI only dispatches actions.
- **Contract**: `BOARD_WIDTH = 10`, `BOARD_HEIGHT = 20`; `type GameState` with `board`, `piece` (kind, rotation, x, y), `next`, `lines`, `status: 'playing' | 'paused' | 'over'`; `newGame(random?: () => number): GameState`; actions `moveLeft/moveRight/rotate/softDrop/hardDrop/tick/togglePause` each returning a new state (no-ops unless `playing`, except `togglePause`); `dropIntervalMs(lines)`; `cellsOf(state)` returning the board with the active piece merged for rendering. Rotation tries the in-place rotation, then one cell left and right (simple wall kick); a locked piece clears full rows, spawns the next piece, and ends the game when the spawn collides.

#### 2. Game tests
- **File**: `src/tetris/game.test.ts`
- **Goal**: lock the rules down with deterministic random.
- **Contract**: covers walls and floor collision, rotation with wall kick, hard drop landing, line clear of 1 and 4 rows, lines counter and speed, game over on blocked spawn, pause freezing every action, the bag yielding each of the seven kinds once per seven pieces.

### Success criteria
#### Automated
- `pnpm test src/tetris/game.test.ts` passes
- `pnpm typecheck` passes

#### Manual
- None

## Phase 2: Game screen and controls
### Overview
The playable screen: board, next-piece preview, lines counter, keyboard and touch controls, pause, game over and new game.

### Required changes
#### 1. Polish texts
- **File**: `src/tetris/copy.ts`
- **Goal**: all user-visible text in one place, as the other features do.
- **Contract**: exported constants for the title "Tetris", "Linie", "Następny", "Pauza"/"Wznów", "Koniec gry", "Nowa gra", "Wróć", control labels ("Lewo", "Prawo", "Obróć", "Niżej", "Zrzuć") and the board's accessible label.

#### 2. Screen
- **File**: `src/tetris/TetrisScreen.tsx`
- **Goal**: render and drive the game; the screen owns timers and key listeners and cleans them up.
- **Contract**: `TetrisScreen({ onBack }: { onBack: () => void })`; heading "Tetris"; board `role="img"` with an aria-label and a `data-testid="tetris-board"`; lines value in `data-testid="tetris-lines"`; keys ArrowLeft/ArrowRight/ArrowUp (rotate)/ArrowDown (soft drop)/Space (hard drop)/P (pause); buttons for each control plus "Pauza"/"Wznów" and "Wróć"; on `over` an overlay with "Koniec gry" and a "Nowa gra" button that restarts with 0 lines; auto-pause when the document becomes hidden.

#### 3. Module entry
- **File**: `src/tetris/index.ts`
- **Goal**: public import surface like the other feature folders.
- **Contract**: exports `TetrisScreen`.

#### 4. Screen tests
- **File**: `src/tetris/TetrisScreen.test.tsx`
- **Goal**: prove the wiring with fake timers.
- **Contract**: pieces fall on timer ticks; keys and buttons move, rotate and drop; pause stops the fall and Wznów resumes; game over shows "Koniec gry" and "Nowa gra" resets the lines; unmount clears timers and listeners; "Wróć" calls `onBack`.

### Success criteria
#### Automated
- `pnpm test src/tetris` passes
- `pnpm lint` passes
- `pnpm typecheck` passes

#### Manual
- On a phone-sized viewport the whole board and the control buttons are visible without scrolling and the buttons are comfortable to tap

## Phase 3: Wire into the main page
### Overview
Make the game reachable from the start screen and cover it end to end.

### Required changes
#### 1. Route
- **File**: `src/start/route.ts`
- **Goal**: add the `tetris` route.
- **Contract**: `Route` gains `'tetris'`; `parseRoute('#tetris') === 'tetris'` (exact match only, like `graj`); `routeHash('tetris') === '#tetris'`.

#### 2. Entry
- **File**: `src/start/entries.ts`
- **Goal**: the fourth start-screen button.
- **Contract**: `{ id: 'tetris', label: 'Tetris', hint: 'Układaj klocki', route: 'tetris' }`, after Razem.

#### 3. Shell
- **File**: `src/start/StartShell.tsx`
- **Goal**: render `TetrisScreen` for the route, in the same wrapper as Graj and Razem, with `onBack` navigating to the start screen.
- **Contract**: no change to other routes.

#### 4. Unit tests
- **File**: `src/start/route.test.ts`, `src/start/StartShell.test.tsx`
- **Goal**: cover the new route and entry; update the assertions that count entries ("three entries"/one "wkrótce" becomes four entries, Tetris enabled, still one "wkrótce").
- **Contract**: the shell test mocks `../tetris/TetrisScreen.tsx` like it does for Graj and Razem; opens it from the entry and comes back; `#tetris` loaded directly shows the screen.

#### 5. End-to-end test
- **File**: `e2e/tetris.spec.ts`
- **Goal**: the real flow in the built app on a mobile viewport.
- **Contract**: from `./`, tap "Tetris", see the board, press ArrowLeft/Space and tap "Obróć", observe a piece change (board accessible state or a cell count), tap "Wróć" and see the start screen.

#### 6. README
- **File**: `README.md`
- **Goal**: mention the new entry where the start screen is described (`README.md:9-11`) and a two-line note that Tetris keeps no data.
- **Contract**: prose only.

### Success criteria
#### Automated
- `pnpm test` passes
- `pnpm lint && pnpm typecheck` passes
- `pnpm build` succeeds
- `pnpm test:e2e e2e/tetris.spec.ts` passes

#### Manual
- On the start screen "Tetris" appears below "Razem"; tapping it opens a working game and "Wróć" returns

## Testing Strategy
Vitest for the pure rules (deterministic RNG) and for the screen (fake timers, `fireEvent.keyDown`/`click`); StartShell and route tests updated for the fourth entry; one Playwright spec on the mobile project. The full e2e suite runs once, in review.

## Performance Notes
200 DOM cells re-rendered at most every 100 ms; no memoisation needed. No new asset enters the precache beyond a few KB of JS.

## References
- `change.md` (issue #44 text), `src/start/` shell, `src/together/` as the pattern for a feature folder, ADR 0002.

## Progress

### Phase 1: Game logic
#### Automated
- [x] 1.1 `pnpm test src/tetris/game.test.ts` passes — 5c5c668
- [x] 1.2 `pnpm typecheck` passes — 5c5c668
#### Manual

### Phase 2: Game screen and controls
#### Automated
- [x] 2.1 `pnpm test src/tetris` passes — a8e257c
- [x] 2.2 `pnpm lint` passes — a8e257c
- [x] 2.3 `pnpm typecheck` passes — a8e257c
#### Manual
- [ ] 2.4 On a phone-sized viewport the whole board and the control buttons are visible without scrolling and the buttons are comfortable to tap

### Phase 3: Wire into the main page
#### Automated
- [x] 3.1 `pnpm test` passes — 51f6891
- [x] 3.2 `pnpm lint && pnpm typecheck` passes — 51f6891
- [x] 3.3 `pnpm build` succeeds — 51f6891
- [ ] 3.4 `pnpm test:e2e e2e/tetris.spec.ts` passes
#### Manual
- [ ] 3.5 On the start screen "Tetris" appears below "Razem"; tapping it opens a working game and "Wróć" returns
