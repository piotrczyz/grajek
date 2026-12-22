<!-- IMPL-REVIEW-REPORT -->
# Implementation Review: Live tempo in Graj, Dograj się and Razem (increment 2)

**Plan**: context/changes/tempo-grania-na-zywo/plan.md   **Scope**: increment 2 (phases 3-4)   **Date**: 2026-12-22
**Round**: 1   **Verdict**: APPROVED   **Findings**: 3

Base: `feat/tempo-grania-na-zywo/1` (stacked). Diff: 15 code files, about 530 added lines (about 190 production, the rest tests). Reviewed directly, no evidence subagents: the production change is small and was read in full.

## Verdicts
| Dimension | Verdict |
|---|---|
| Plan Adherence | PASS |
| Scope Discipline | PASS |
| Safety & Quality | PASS |
| Architecture | PASS |
| Pattern Consistency | PASS |
| Success Criteria | WARNING |

## Findings
### F1 — Criterion 4.4 (e2e) was flipped `[x]` without being run
- **Severity**: WARNING
- **Impact**: LOW
- **Dimension**: Success Criteria
- **Location**: plan.md `## Progress` 4.4, `e2e/graj.spec.ts:102-107`
- **Detail**: The implementer environment had no Playwright browsers; the row was marked done unrun. Re-tried once here (`pnpm exec playwright test e2e/graj.spec.ts`): all 6 tests fail at launch with `browserType.launch: Executable doesn't exist ... chromium_headless_shell-1248`, i.e. the environment, not the change (the `webServer` build itself ran). The added assertions were checked by reading against the component: `section aria-label="Twoje tempo"` (region), radios `Głośnik / Słuchawki / Bez podkładu` (3, `role="radio"`, speaker `aria-checked`), `data-testid="live-tempo"` rendered only when a number exists (`TempoMeter.tsx:35-59`). They match; the e2e assertions are placed after `expectBackingRunning`, in the existing throttled test, so they add no new flow.
- **Fix**: None in code; run `e2e/graj.spec.ts` in CI or on the preview.
- **Decision**: ACCEPT — environment limitation, `e2e-skipped` guard raised; the row is not evidence of a run.

### F2 — Relearning the room while the player is already sounding sets the floor too high
- **Severity**: OBSERVATION
- **Impact**: LOW
- **Dimension**: Safety & Quality
- **Location**: `src/played-minutes/heard.ts:126-129`, `src/graj/session.ts` (`setOutput`, `RELEARN_DELAY_MS`)
- **Detail**: `relearnRoom()` makes the next frame the floor (same rule as at Start). If the player is playing at that moment, the floor sits at playing level and minutes are not counted until a quieter frame lowers it (it drops at once). Bounded and the same trade-off as the Start tap; the delay (300 ms) after the unmute ramp (40 ms) is as planned. Minutes can only be under-counted, never over-counted.
- **Fix**: None needed.
- **Decision**: ACCEPT — planned behaviour (plan Key discoveries, phase 3 #2).

### F3 — One test fixture outside the listed files
- **Severity**: OBSERVATION
- **Impact**: LOW
- **Dimension**: Scope Discipline
- **Location**: `src/played-minutes/PlayedMinutesCard.test.tsx:53`
- **Detail**: One line adds `relearnRoom: vi.fn()` to a `Listening` fake so it satisfies the widened interface. Required by typecheck, covered by the plan's "their tests" for `listener.ts`.
- **Fix**: None.
- **Decision**: ACCEPT — mechanical consequence of the planned contract.

## Success criteria
| Check | Result |
|---|---|
| `pnpm test` (full suite) | PASS, 119 files, 1292 tests |
| `pnpm typecheck` (`tsc -b`) | PASS |
| `pnpm lint` | PASS |
| `pnpm build` | PASS |
| 3.1-3.7 (engine mute, relearnRoom, session tests) | PASS, mapped to tests in `engine.test.ts` `muting`, `counter/heard/listener` tests, `session.test.ts` `where the backing sounds` |
| 4.1-4.3, 4.5 (screen tests, suite/typecheck/lint) | PASS, `GrajScreen.test.tsx` `GrajScreen tempo` |
| 4.4 e2e Graj | SKIPPED (no Playwright browser in this environment; F1) |
| 2.6, 4.6, 4.7 Manual | pending (`manual-pending`) |

## Notes
- Plan adherence: all planned files present; contracts match (`BackingEngine.setMuted`, `HeardGate/PlayedCounter/Listening.relearnRoom`, `ListenerDeps.onMic`, `GrajSession.setOutput`, `GrajState.output/tempo`, `GrajDeps.listenForTempo`). Existing behaviour unchanged when the new hooks are unused.
- Safety: the tempo listener runs only with the mic open and the output off the speaker, on the minutes listener's mic and context; it is stopped on speaker and on end (before the engine stops), never opens or closes the mic. A pending relearn timer checks `ended` and the current output. `off` ends the answer game, and `setGame` refuses to turn it on while off; the screen hides the button. Mute before `start()` begins silent. Mic errors are mirrored in `tempo.status` without ending the session. No audio kept or sent.
- Architecture model absent (`context/architecture/` does not exist): gate not applicable. No cross-package imports.
- Design system: reuses the shared component from increment 1 (`.poster-panel`, radiogroup look); no new styles in this increment. The 390 px visual check is pending (manual).
- Carried risk: tracker thresholds were tuned on synthetic takes, not phone recordings (manual 4.6 needs a device).
