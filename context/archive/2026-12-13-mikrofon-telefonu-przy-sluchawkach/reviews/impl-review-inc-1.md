<!-- IMPL-REVIEW-REPORT -->
# Implementation Review: Built-in microphone with headphones connected

**Plan**: context/changes/mikrofon-telefonu-przy-sluchawkach/plan.md   **Scope**: increment 1 (phase 1)   **Date**: 2026-12-13
**Round**: 1   **Verdict**: APPROVED   **Findings**: 2

## Verdicts
| Dimension | Verdict |
|---|---|
| Plan Adherence | PASS |
| Scope Discipline | PASS |
| Safety & Quality | PASS |
| Architecture | PASS (no `context/architecture/` model; gate not applicable) |
| Pattern Consistency | PASS |
| Success Criteria | PASS |

Diff base: `origin/main` (39403de). Code diff is two files (`src/spike-nuty/audio/mic.ts`, `mic.test.ts`), reviewed inline, no evidence subagents. Local `main` is stale, so the diff was taken against `origin/main`.

## Success criteria run locally
- `pnpm test` (full suite, JSON reporter): 1233 tests, 0 failed, 0 failed suites (includes the new `mic.test.ts` cases) — PASS
- `pnpm lint` — PASS (exit 0)
- `pnpm typecheck` (`tsc -b`) — PASS
- `pnpm build` — PASS (only the existing chunk-size warning)
- Manual 1.5, 1.6: pending, client device test (see guards).

## Findings
### F1 — Built-in label patterns and iOS output routing are unverified assumptions
- **Severity**: OBSERVATION
- **Impact**: MEDIUM
- **Dimension**: Plan Adherence
- **Location**: `src/spike-nuty/audio/mic.ts:46-47`
- **Detail**: `BUILTIN_LABEL` / `EXTERNAL_LABEL` are guesses until tested on an iPhone with AirPods; whether iOS keeps output in the headphones after choosing the built-in mic is also unverified. Failure mode is a silent fallback to today's behaviour. Recorded in plan-brief "Open risks".
- **Fix**: none now; extend patterns after the client's device test.
- **Decision**: ACCEPT — deliberate trade-off recorded in plan-brief Key decisions (Classifier, Selection approach); carried as `decision-to-verify`.

### F2 — A session with an unlabelled default input also opens a second stream when a built-in candidate exists
- **Severity**: OBSERVATION
- **Impact**: LOW
- **Dimension**: Safety & Quality
- **Location**: `src/spike-nuty/audio/mic.ts:76-92`
- **Detail**: The upgrade runs unless the active label already looks built-in, so a default whose label matches no pattern (for example "Default") plus a built-in device in the list triggers a second `getUserMedia`. The second call is guarded (id verified, first stream kept on any doubt, errors swallowed) and matches the plan's contract; cost is one extra call at start.
- **Fix**: none.
- **Decision**: ACCEPT — matches plan Implementation Approach step 2.

## Checks
- Constraints: every `getUserMedia` call carries the three processing flags `false` (`MIC_CONSTRAINTS`); the first stream is stopped only after the second's `deviceId` equals the requested one; `stop()` stops the active stream; `MicError` mapping applies to the first call only and is unchanged.
- No candidate means exactly one `getUserMedia` call; tests cover headset to built-in switch, built-in default, no candidate, external veto, second call rejecting, deviceId mismatch, `enumerateDevices` missing and rejecting, and `denied` on the first call.
- Files in diff match the plan (code files); no out-of-plan code files; callers, recorder and UI untouched.
