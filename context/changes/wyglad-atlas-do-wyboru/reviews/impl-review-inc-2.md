<!-- IMPL-REVIEW-REPORT -->
# Implementation Review: Atlas design as a selectable alternative look (increment 2, A2)

**Plan**: context/changes/wyglad-atlas-do-wyboru/plan.md   **Scope**: increment 2 (phases 5-8)   **Date**: 2026-12-09
**Round**: 2   **Verdict**: APPROVED   **Findings**: 6

Base: `feat/wyglad-atlas-do-wyboru/1` (stacked; `git diff feat/wyglad-atlas-do-wyboru/1...HEAD`,
commits 29c27bd..c59b9a6). Code diff: 40 files, +1765/-24 outside `context/`. Evidence: one
read-only subagent (plan drift, poster-unchanged, hooks, state preservation, contracts) plus direct
reads of `App.tsx`, `ProfileScreen.tsx`, `WeekView.tsx`, `InstrumentsCard*.tsx`,
`NotificationsPanel.tsx`, `StartScreen.atlas.tsx`, `DesignFrame.tsx`, `atlas.css`.

## Verdicts
| Dimension | Verdict |
|---|---|
| Plan Adherence | PASS |
| Scope Discipline | PASS |
| Safety & Quality | PASS |
| Architecture | PASS |
| Pattern Consistency | PASS |
| Success Criteria | PASS |

## User rules checked
- **Poster unchanged**: `git diff -w` on all 17 containers shows only added imports, `useDesign()`,
  atlas branches and re-indentation; no poster class, text, attribute or element changed
  (`App.tsx:72` `journal-layout` stays on the same `<div>` in poster; `ProfileScreen.tsx:89-96`
  header and `:117-129` log button identical). Existing poster unit tests and all poster e2e specs
  pass unedited. `src/design/**`, `WeekStaff.tsx`, `route.ts`, `profileStore.ts` untouched.
- **No duplication**: every `*.atlas.tsx` is stateless (no hooks; props + callbacks) and imports its
  UI only from `src/atlas/index.ts`; no atlas view re-implements an exported component. One local
  styling hit (F2). Copy literals duplicated between poster JSX and atlas views/constants (F5).
- **Switching keeps state**: `App.tsx` and `ProfileScreen.tsx` never early-return above stateful
  children; `LogPractice` stays in the same slot (`ProfileScreen.tsx:97-118`), leaf cards keep their
  own state; `GoalChooser` and `PracticeTimeEditor` return before the atlas branch. Exception: the
  add-instrument form (F1); `ReminderDays` remounts but holds only persisted state (F4).
- **Owned files only**: every changed file is in A2's list (`App.tsx` atlas chrome only).
- **Implementer's open point, atlas journal scrollable at 390 px**: verified. With a profile and
  atlas set, `main.atlas-frame` has `overflow-y: auto`, scrollHeight 1261 / clientHeight 844 at
  390 × 844 (1322 / 844 at 320); a wheel scroll reaches `scrollTop = max` (417 / 478) and the last
  card's bottom sits at 822 px inside the 844 px viewport; the "Wygląd aplikacji" section is visible
  after scrolling. Body stays `overflow: hidden` (atlas scrolls in the frame, as in poster).

## Findings
### F1 — Add-instrument form remounts on a design switch
- **Severity**: WARNING
- **Impact**: LOW
- **Dimension**: Plan Adherence
- **Location**: src/instruments/InstrumentsCard.tsx:76-109, src/instruments/InstrumentsCard.atlas.tsx:22-56
- **Detail**: In atlas `AddInstrumentForm` is passed as the `form` prop into `InstrumentsAtlas >
  section > Disclosure`, in poster it sits under a plain `<section>`; the parent element type
  differs, so switching the look while "Dodaj instrument" is open remounts the form and drops its
  `choice`, typed `other` name, `saving` and `failed` state. Phase 7 required "`InstrumentsCard`
  keeps `AddInstrumentForm` at the same path or lifts its state", and the Desired End State says a
  typed value stays across a switch. Reachable: the selector is the next section after the card.
- **Fix**: keep the form's draft across a switch (lift `choice`/`other` into `InstrumentsCard` and pass them down, or keep the form at one element path in both designs), and add a test that switches design while adding with "Inny" and a typed name, and both survive.
- **Decision**: FIXED (9278b5d) — verified r2: `choice`/`other` lifted into `InstrumentsCard` (`InstrumentsCard.tsx:45-55`), passed to `AddInstrumentForm` as controlled props in both looks, reset on close/cancel/added/toggle; `InstrumentsCard.design.test.tsx` switches poster -> atlas -> poster with "Inny" + "Akordeon" and asserts both survive (red without the fix per fix-r1-inc-2.md).

### F2 — Local layout styling in the atlas start view
- **Severity**: WARNING
- **Impact**: LOW
- **Dimension**: Pattern Consistency
- **Location**: src/start/StartScreen.atlas.tsx:34
- **Detail**: `<p className="m-0 flex justify-between gap-2">` is the only `className` in any
  `*.atlas.tsx`; it lays out the week heading and minutes locally. The area rule forbids local
  styling in atlas views (all look comes from `src/atlas/`), and the user asked for no local restyles.
- **Fix**: express the heading and minutes with a shared atlas piece (e.g. `RowList`/`Row` label + value, or `Lead`); if none fits the reference, stop per the area rule and ask for the variant in increment 1 instead of styling locally.
- **Decision**: FIXED (9278b5d) — verified r2: heading and minutes now `RowList` > `Row` from `src/atlas/index.ts`; no `className` left in any `*.atlas.tsx`.

### F3 — Unused copy constant
- **Severity**: WARNING
- **Impact**: LOW
- **Dimension**: Pattern Consistency
- **Location**: src/start/copy.ts (`CREATE_PROFILE_LINK`)
- **Detail**: added in this increment and referenced nowhere (the atlas `home` has no profile pill,
  which matches the reference); dead code.
- **Fix**: remove `CREATE_PROFILE_LINK`.
- **Decision**: FIXED (9278b5d) — verified r2: constant removed, no references (typecheck and lint pass).

### F4 — Reminder days remount inside the atlas notifications view
- **Severity**: OBSERVATION
- **Impact**: LOW
- **Dimension**: Plan Adherence
- **Location**: src/push/NotificationsPanel.tsx:95-107
- **Detail**: `<ReminderDays />` is passed as a prop into `NotificationsAtlas`, so a switch remounts
  it and it re-reads its days from IndexedDB. Its state is persisted on each toggle, so nothing the
  user entered is lost.
- **Fix**: none needed.
- **Decision**: ACCEPT — no user-visible state loss.

### F5 — Copy literals duplicated between poster JSX and atlas views
- **Severity**: OBSERVATION
- **Impact**: LOW
- **Dimension**: Pattern Consistency
- **Location**: src/profile/CreateProfileScreen.atlas.tsx:34-62, src/weekly-report/copy.ts (new
  `REPORT_*`), src/profile/ProfileScreen.atlas.tsx, src/profile/AppChrome.atlas.tsx
- **Detail**: the atlas views use the same texts as the poster, which keeps them as literals in its
  JSX ("poster JSX literally unchanged" is a plan rule), so each text now exists twice. Also
  `WeekView.tsx` atlas branch repeats the per-day derivation of the poster loop, and
  `BadgesCard.atlas.tsx` calls `badgeById()`/`retroSummary()` (pure lookups) itself.
- **Fix**: none in this change; moving poster literals to constants would edit poster JSX.
- **Decision**: ACCEPT — trade-off of the plan's "poster JSX literally unchanged" rule (Implementation Approach).

### F6 — Atlas start drops the poster profile pill and week link
- **Severity**: OBSERVATION
- **Impact**: LOW
- **Dimension**: Plan Adherence
- **Location**: src/start/StartScreen.atlas.tsx:23-50
- **Detail**: atlas start has no profile pill, the week panel is not a link, and the poster `nav`
  landmark is absent. The atlas `home` page has none of these, and no spec depends on them; all
  cross-area start contracts (`/^Graj/`, `/Dograj się/`, `/Razem/`, "Dziennik ćwiczeń", "Raport
  tygodnia") hold.
- **Fix**: none.
- **Decision**: ACCEPT — matches the atlas reference.

## Success criteria
| # | Check | Result |
|---|---|---|
| 5.1 / 6.1 / 7.1 | `corepack pnpm exec vitest run --reporter=json` (full suite) | PASS — 1325/1325 tests, 421 files |
| — | `corepack pnpm typecheck` | PASS |
| — | `corepack pnpm lint` | PASS |
| — | `corepack pnpm build` | PASS |
| 8.1 | Full e2e (`E2E_PORT=4284 corepack pnpm exec playwright test`, own preview built with the test VAPID key), includes `e2e/atlas/start-journal.spec.ts`, journal, start, report and design-switch specs | PASS — 45/45. Note: 4184 was held by another process (not ours, left running); the first run against it failed on every design spec because it served a different build, so the run was repeated on 4284. |
| 8.2 | `playwright test -c playwright.screens.config.ts e2e/screens/start-journal.screens.ts` with `SCREENSHOT_DIR` in a scratch folder | PASS — 5 tests, shots written, `git status --porcelain` empty |
| — | 390 px / 320 px scroll of the atlas journal (ad-hoc Playwright script) | PASS — see *User rules checked* |
| 5.2, 6.2, 7.2, 8.3 | Manual: atlas views vs reference pages; PR check items | pending — screenshots compared by a separate worker; listed in the PR QA brief |

## Round 2
Re-review of fix commit 9278b5d (F1-F3), evidence `reviews/fix-r1-inc-2.md` (full suite 1326/1326 vs
baseline 1325, red-first for the new test recorded; not re-proved). Branch also carries the clean
merge 00a0e7d of increment 1 (adds the shared `InstrumentPicker`; not applicable to this increment's
add-instrument form, which has no screen header).

| Check | Result |
|---|---|
| `corepack pnpm exec vitest run src/instruments src/start` | PASS — 7 files, 49/49 |
| `corepack pnpm typecheck` | PASS (exit 0) |
| `corepack pnpm lint` | PASS (exit 0) |
| `corepack pnpm build` (test VAPID key) | PASS |
| `E2E_PORT=4277 playwright test e2e/atlas e2e/instruments.spec.ts e2e/design-switch.spec.ts`, own `vite preview --port 4277` (stopped after; the config's webServer could not start from this worktree path, so the preview was started by hand) | PASS — 11/11 |

Regression sweep: the fix touches only `src/instruments/**` and `src/start/**` (A2-owned); poster
JSX unchanged (the poster branches only gain the controlled draft props on `AddInstrumentForm`; no
element, class or text changed); no `className` in any `*.atlas.tsx`; ACCEPT findings F4-F6 untouched.
