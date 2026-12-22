<!-- IMPL-REVIEW-REPORT -->
# Implementation Review: Live tempo in Graj, Dograj się and Razem (increment 3)

**Plan**: context/changes/tempo-grania-na-zywo/plan.md   **Scope**: increment 3 (phases 5-6)   **Date**: 2026-12-22
**Round**: 1   **Verdict**: APPROVED   **Findings**: 3

Base: `feat/tempo-grania-na-zywo/2` (stacked). Diff: 6 code files, about 250 added lines (about 45 production, the rest tests). Reviewed directly, no evidence subagents: the production change is small and was read in full.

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
### F1 — Criterion 6.4 (e2e) not run
- **Severity**: WARNING
- **Impact**: LOW
- **Dimension**: Success Criteria
- **Location**: plan.md `## Progress` 6.4, `e2e/dograj.spec.ts:80-92`
- **Detail**: Playwright browsers are not installed in this environment, so `pnpm exec playwright test e2e/dograj.spec.ts` cannot launch. The implementer correctly left the row `[ ]`. The added assertions were checked by reading against the component and screen: region `Twoje tempo`, two radios (`Głośnik` checked by default), `Słuchawki` disabled while a take runs (`locked = running`, `DograjScreen.tsx:449`), `live-tempo` rendered only when a number exists (`TempoMeter.tsx`), absent on the speaker. They sit inside the existing recording test and add no new flow.
- **Fix**: None in code; run `e2e/dograj.spec.ts` in CI or on the preview.
- **Decision**: ACCEPT — environment limitation, `e2e-skipped` soft guard; 6.4 stays `[ ]` and is not evidence of a run.

### F2 — No reference tempo when the base is a recorded track
- **Severity**: OBSERVATION
- **Impact**: LOW
- **Dimension**: Safety & Quality
- **Location**: `src/dograj/session.ts` (`referenceBpm: d.base.kind === 'backing' ? d.base.bpm : null`)
- **Detail**: Without a hint the tracker may return half or double the tempo over a track. Recorded in the plan (Key discoveries, "accepted and documented"); the screen shows no set tempo for a track, so no wrong comparison is displayed.
- **Fix**: None.
- **Decision**: ACCEPT — planned trade-off (plan Key discoveries).

### F3 — Tracker accuracy on real phone recordings is unverified
- **Severity**: OBSERVATION
- **Impact**: MEDIUM
- **Dimension**: Success Criteria
- **Location**: plan.md 6.6
- **Detail**: Thresholds were tuned on synthetic takes; "the take sounds the same" and the reading during a real take need a phone. The session tests prove the PCM and played minutes are identical with and without the listener.
- **Fix**: None; manual check on a device.
- **Decision**: ACCEPT — carried risk, `manual-pending`.

## Success criteria
| Check | Result |
|---|---|
| `pnpm test` (full suite) | PASS, 119 files, 1308 tests |
| `pnpm typecheck` (`tsc -b`) | PASS |
| `pnpm lint` | PASS |
| 5.1-5.4 (session tests: reference for backing/track, no start on speaker, every end stops tempo before mic, take and minutes unchanged) | PASS, `src/dograj/session.test.ts` |
| 6.1-6.3 (screen tests: two outputs, locked while recording, headphones passed, reading during take, no set tempo for a track) | PASS, `DograjScreen.test.tsx`, `DograjTrackScreen.test.tsx` |
| 6.4 e2e Dograj | SKIPPED (no Playwright browser; F1) |
| 6.5, 5.5 suite/typecheck/lint | PASS |
| 2.6, 4.6, 4.7, 6.6, 6.7 Manual | pending (`manual-pending`) |

## Notes
- Plan adherence: contracts match (`TakeDeps.headphones`, `TakeDeps.listenForTempo`, `TakeState.tempo`, `TempoMeter` with outputs speaker/headphones only, choice locked while a take runs, `headphones` passed to `start`). Only planned files touched.
- Safety: the tempo listener starts at count-in on the already open mic, only when `headphones` is true, and is stopped in the single finalize path before `mic.stop()`; it never opens or closes the mic or context and does not touch the recorder or the minutes. A listener failure sets `tempo.status` and the take goes on. No audio kept or sent.
- Architecture model absent (`context/architecture/` does not exist): gate not applicable. No cross-package imports.
- Design system: reuses the shared component; no new styles. The 390 px check is pending (manual 6.7).
