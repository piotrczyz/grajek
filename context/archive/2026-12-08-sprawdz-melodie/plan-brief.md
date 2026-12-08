# Sprawdź melodię (S-09) — Plan Brief
Full plan: `context/changes/sprawdz-melodie/plan.md` · slice text and owner directions: `change.md` · roadmap slice S-09: `context/foundation/roadmap.md`

## What & why
FR-007 (nice-to-have, last slice of stage 1): a player who wants to play a specific melody can check their playing against its notes. Today this exists only as the hidden team prototype `?spike=nuty`, which sends anonymous telemetry and shows a percent score. The slice turns it into a small, optional player option inside Graj that keeps data on the phone and describes rather than scores.

## Starting point
- S-01 (on the base branch `feat/graj-z-podkladem/1`) gives a start screen with three entries, a hash router (`src/start/route.ts:4`) and Graj, whose first view is an instrument grid (`src/graj/GrajScreen.tsx:141-167`).
- The spike already holds everything the option needs in modules that do not import telemetry: mic, metronome, pitch tracker, segmentation, grading with octave-agnostic comparison, the staff, result counts and an on-device recognition estimate (`src/spike-nuty/telemetry/record.ts:219`, pure).
- Only `SpikeScreen.tsx` wires the telemetry queue and the device id (`SpikeScreen.tsx:4,25-27,321-352`).

## Desired end state
Graj's instrument picker has a secondary "Sprawdź melodię" button leading to `#melodia`: pick the instrument, pick one of two public-domain melodies shown on a staff, play to a counted-in metronome, then see the melody with your playing aligned under it, a one-line description in words and the list of notes that differed; or, when the app could not hear the playing well, a plain "could not recognize" message instead of guesses. No network, no storage, no percent, start screen unchanged, spike unchanged.

## Complexity
LOW — one new lazily loaded module that reuses the spike's tested engine, plus one route, one button and one e2e spec. No data, no schema, no server, no dependency change; the only judgment calls are wording and the could-not-recognize threshold.

Skipped: rs-research (Jev p=0.11; the reusable spike modules and the S-01 shell were read directly), rs-frame (Jev p=0.17; the slice states an outcome, not a cause).

## Key decisions made
| Decision | Choice | Why | Source |
|---|---|---|---|
| Research step | skipped | the shape is clear from the slice and a direct read of `src/spike-nuty/` and `src/start/` | Jev (p=0.11) |
| Framing step | skipped | the slice states an observable outcome, no stated cause | Jev (p=0.17) |
| Areas | one area, A1 S-09; one increment inside it | given by the orchestrator; the option touches one feature | Orchestrator |
| Increments | one increment, two phases, User-visible yes | owner: "as few increments as sensible (one is fine)"; new player-facing screen | Issue |
| Where the option lives | secondary button on Graj's instrument picker, route `#melodia`; start screen untouched | roadmap S-09 risk "must not turn the start screen into a fourth entry; it stays inside Graj"; owner: "without crowding the start screen"; picking an instrument starts sound (`GrajScreen.tsx:126-132`) so the button must be on the picker | Auto |
| Reuse of the spike | import spike modules in place (logic, audio, Staff, staffModel, results, `attemptDetails`); no edits under `src/spike-nuty/` or `functions/`; no move to a shared module | owner: "reuse what fits rather than duplicating" and "keep the spike working"; a move would rewrite ~30 spike files for no player gain | Auto |
| Telemetry and storage | none: no queue, no device id, no network call, attempts not stored | PRD v2 "without an account no playing data leaves the phone" (`prd-v2.md:59,206`), ADR 0001 | Auto |
| Result presentation | no percent and no "Wynik"; one line in words ("Zgodnie z nutami: N z M"), list of differing notes in words, colour legend named in words | PRD v2 describe-not-grade and not-red-from-green rules (`prd-v2.md:112,207,219`), ADR 0003, ADR 0002 | Auto |
| Uncertain recognition | show "could not recognize" when no note events or on-device `estimatedAccuracy` < 0.7 (named constant) | business rule "when recognition is uncertain the app says it could not recognize the playing instead of guessing" (ADR 0003); reuses the spike's heuristic, no new one | Auto |
| Melodies offered | "Wlazł kotek" and "Panie Janie"; the low-register test exercise is not offered | both public domain (PRD repertoire rule); "Wlazł kotek" is also the S-01 backing piece (`src/graj/repertoire/pieces.ts:8-10`); the exercise is a team recognition test | Auto |
| Instrument handling | same grid as Graj minus Perkusja; Klarnet/Trąbka → B♭ (+2), all others C; octave ignored | spike supports only B♭ and C (`logic/pitch.ts:17-20`); drums cannot play a melody; `ignoreOctave` lets cello, guitar or flute play in their own register | Auto |
| Player settings | none: fixed 60 BPM, 5 s prep, audible metronome, auto latency correction on | PRD rule "no settings screen before playing" in stage 1; values are the spike defaults tested on the owner's iPhone (`SpikeScreen.tsx:162-166`) | Auto |
| Played minutes | not counted during a melody check | owner: keep S-09 small; the played-minutes listener is a separate mic pipeline (`src/played-minutes/listener.ts:9`); Graj keeps counting | Auto |
| Bundle | the option is a lazy chunk like the spike (`src/main.tsx:9-11`) | NFR first sound within a dozen or so seconds; VexFlow and pitchy stay out of the main chunk | Auto |
| "Wróć" target | back to Graj (`#graj`) | the option is reached from Graj | Auto |

## Scope
In: `src/melodia/` (helpers, copy, screen, lazy entry, tests), the `melodia` route, the shell's lazy render, the Graj picker button, one e2e spec.
Out: start screen changes, spike or functions changes, telemetry, storage, percent score, settings, new melodies, other transpositions, played-minutes counting during the check.

## Architecture / Approach
A new module `src/melodia/` mirrors the spike's recording flow but imports its modules instead of copying them, and leaves out settings, diagnostics and telemetry. One route `melodia` in the main-chunk router; `StartShell` renders the lazy screen in `Suspense`. Graj gets an optional `onCheckMelody` prop so its tests and the session code stay unchanged.

## Increments at a glance
| # | Delivers | Depends on | User-visible | Key risk |
|---|---|---|---|---|
| 1 | "Sprawdź melodię" option inside Graj | — (stacked on S-01's branch) | yes | merge conflicts with sibling slices that also edit `GrajScreen.tsx`, `route.ts` and `StartShell.tsx` |

## Phases at a glance
| Phase | Increment | Delivers | Key risk |
|---|---|---|---|
| 1 | 1 | `src/melodia/` helpers, copy, screen, tests | recording teardown on unmount / during the permission prompt |
| 2 | 1 | route, shell, Graj button, e2e | VexFlow leaking into the main chunk |

Prerequisites: S-01 (base branch `feat/graj-z-podkladem/1`).

## Open risks & assumptions
- Sibling stage-1 slices (S-02, S-04, S-06, S-08) are stacked on the same S-01 branch and likely edit `GrajScreen.tsx`, `src/start/route.ts` and `StartShell.tsx`; the edits here are kept additive (one route value, one render branch, one optional prop and button) so later merges stay small.
- The 0.7 recognition threshold is a starting value; the spike's verdict (`src/spike-nuty/README.md` `## Werdykt`) is not filled in yet, so real-device quality is confirmed only by manual check 1.5.
- The production option depends on spike modules; deleting the spike later requires moving them first (noted for whoever retires the spike).

## Success criteria (summary)
Unit tests for `src/melodia`, the route and the shell; an e2e flow with a fake microphone that makes zero `/api/` requests; Graj and spike e2e specs still green; spike and functions untouched; build passes with no VexFlow in the main chunk; lint and typecheck. Manual: real-instrument check on a phone and the start screen unchanged.
