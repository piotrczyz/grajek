<!-- IMPL-REVIEW-REPORT -->
# Implementation Review: Live tempo in Graj, Dograj się and Razem (increment 1)

**Plan**: context/changes/tempo-grania-na-zywo/plan.md   **Scope**: increment 1 (phases 1-2)   **Date**: 2026-12-22
**Round**: 1   **Verdict**: APPROVED   **Findings**: 2

Base: `origin/feat/mikrofon-telefonu-przy-sluchawkach/1` (stacked). Diff: 11 code files, about 790 added lines, all new files under `src/tempo/` plus `src/design/poster.css` and one design-system row. Reviewed directly (no evidence subagents: code is one new module read in full).

## Verdicts
| Dimension | Verdict |
|---|---|
| Plan Adherence | PASS |
| Scope Discipline | PASS |
| Safety & Quality | PASS |
| Architecture | PASS |
| Pattern Consistency | PASS |
| Success Criteria | PASS |

## Findings
### F1 — "Restarts smoothing on reference change" test cannot tell restart from no restart
- **Severity**: OBSERVATION
- **Impact**: LOW
- **Dimension**: Success Criteria
- **Location**: src/tempo/tracker.test.ts:80-89
- **Detail**: The test plays 90 BPM, switches the reference 100 -> 80 and asserts the first later answer is within 4% of 90. Both the old and the new range contain 90, so the median of three would give the same answer without `recent = []` (tracker.ts, `setReference`). Criterion 1.3 is therefore only partly proven; the code itself is the one-line reset and is correct.
- **Fix**: Make the reference change move the range so a stale estimate would be out of it (e.g. 90 BPM played, reference 100 then 130), and assert the first answer equals the new range's own estimate.
- **Decision**: ACCEPT — test weakness only, the behaviour is a single trivially visible line; can be tightened when a later increment touches the tracker.

### F2 — Manual design check of the component is pending
- **Severity**: OBSERVATION
- **Impact**: LOW
- **Dimension**: Success Criteria
- **Location**: plan.md 2.6
- **Detail**: Look at 390 px and narrower, contrast and focus are not verifiable from the diff alone (the component is not rendered in any screen until increment 2). CSS review: only existing tokens (`--poster-line/-surface/-muted/-yellow/-ink/-highlight/-display`, all defined), hard 2 px borders, 44 px min height, `overflow-wrap: anywhere`, global `.poster-app` focus-visible rule covers the buttons, selected state copies the Graj radiogroup look. No issue found by reading.
- **Fix**: Record the design-system check in the PR description of increment 2, where the component first renders.
- **Decision**: ACCEPT — manual row stays pending (`manual-pending` guard).

## Success criteria
| Check | Result |
|---|---|
| `pnpm typecheck` (`tsc -b`) | PASS |
| `pnpm lint` | PASS |
| `pnpm test` (full suite, JSON reporter) | PASS, 1261/1261; `src/tempo`: tracker 7, listener 8, TempoMeter 13 |
| `pnpm build` | PASS |
| 1.1-1.5, 2.1-2.4 (mapped to named tests above) | PASS; 1.3 partly, see F1 |
| 2.6 Manual: look at 390 px | pending (F2) |

## Notes
- Plan adherence: planned files = diff files; tracker, listener, types, component, copy, index, tests, `.tempo-meter*` CSS and the design-system table row all present. Contracts match the plan (`createTempoTracker`, `listenForTempo` stop semantics, `TempoMeter` props, `role="status"` only on the message, number not a live region). Architecture model absent (`context/architecture/` does not exist): gate not applicable.
- Safety: no audio kept or sent; listener opens/closes neither mic nor context; stop is idempotent, silences the port handler, disconnects only its own nodes, and a stop before the worklet loads creates no node. `createNode`/`connect` failures reach `onFailed`.
- Imports are intra-package (`../played-minutes`, `../dograj/audio/recorder`, `../spike-nuty/audio/mic`), all resolved by typecheck; no cross-package barrel concern.
- Carried risks (not defects of this increment): tracker thresholds were tuned on synthetic takes, not phone recordings; tracker cost on the main thread (plan Performance Notes).
