<!-- IMPL-REVIEW-REPORT -->
# Implementation Review: Live tempo in Graj, Dograj się and Razem (increment 4)

**Plan**: context/changes/tempo-grania-na-zywo/plan.md   **Scope**: increment 4 (phases 7-8)   **Date**: 2026-12-22
**Round**: 1   **Verdict**: APPROVED   **Findings**: 3

Base: `feat/tempo-grania-na-zywo/3` (stacked). Last increment of the change. Diff: 6 code files, about 110 production lines, the rest tests. Reviewed directly, no evidence subagents: the production change is small and was read in full.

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
### F1 — Criterion 8.3 (e2e Razem) not run
- **Severity**: WARNING
- **Impact**: LOW
- **Dimension**: Success Criteria
- **Location**: plan.md `## Progress` 8.3, `e2e/razem.spec.ts:98-109`
- **Detail**: Playwright browsers are not installed in this environment, so `pnpm exec playwright test e2e/razem.spec.ts` cannot launch (and 6.4 from the previous increment is the same). The implementer correctly left 8.3 `[ ]`. The new assertions were read against the component and screen: region `Twoje tempo`, three radios (`Głośnik` checked by default), no `live-tempo` on the speaker, no `Skocznie` radio, no Szybciej / Wolniej / Tonacja buttons; the existing assertions in the same test still cover "no `getUserMedia`, no network, one audio context" on the speaker.
- **Fix**: None in code; run `e2e/razem.spec.ts` and `e2e/dograj.spec.ts` in CI or on the preview.
- **Decision**: ACCEPT — environment limitation (rs-core §11), `e2e-skipped` soft guard; 6.4 and 8.3 stay `[ ]` and are not evidence of a run.

### F2 — Doc comment of `ShareAction` now sits above the new constant
- **Severity**: OBSERVATION
- **Impact**: LOW
- **Dimension**: Pattern Consistency
- **Location**: `src/together/TogetherScreen.tsx:42-46`
- **Detail**: The new `TEMPO_OUTPUTS` constant was inserted between the existing `/** How the room link leaves the phone … */` comment and `export interface ShareAction`, so two doc comments stack and the first no longer sits on the interface it describes. Cosmetic; no behaviour change. It is a code file, so it is not a review-time prose fix.
- **Fix**: Move the `TEMPO_OUTPUTS` block above the `ShareAction` comment.
- **Decision**: ACCEPT — cosmetic, not worth a fix round on the last increment; note for a later touch of the file.

### F3 — Behaviour on real phones is unverified
- **Severity**: OBSERVATION
- **Impact**: MEDIUM
- **Dimension**: Success Criteria
- **Location**: plan.md 7.8, 8.5
- **Detail**: Opening the microphone on the playing context on an iPhone may change the backing's volume or timing; the group reading with several phones needs devices. The session tests prove the order (`openMic` called synchronously in the same step as `setOutput`, `session.test.ts:468`), the cleanup (listener stopped before the microphone on speaker, on end, on hidden page; a late-opening microphone closed at once, `:490-562`) and that a refusal leaves the mode playing (`:617`). The tracker thresholds were tuned on synthetic takes only.
- **Fix**: None; manual check on devices.
- **Decision**: ACCEPT — planned risk (plan-brief open risks), `manual-pending` and `decision-to-verify` guards.

## Success criteria
| Check | Result |
|---|---|
| `pnpm test` (full suite, json reporter) | PASS, 1331 tests, 0 failed |
| `pnpm typecheck` (`tsc -b`) | PASS |
| `pnpm lint` | PASS |
| `pnpm build` | PASS (PWA generated) |
| 7.1-7.6 (`src/together/session.test.ts`: no `getUserMedia` on speaker, `openMic` synchronous with `setOutput`, speaker/end/hidden page close listener then mic, late mic closed, off mutes and early choice applied at start, refusal keeps playing, no network) | PASS |
| 8.1-8.2 (`src/together/TogetherScreen.test.tsx`: component with room tempo and group note, no style/tempo/key control, expectations updated) | PASS |
| 8.3 e2e Razem | SKIPPED (no Playwright browser; F1) |
| 7.7, 8.4 suite/typecheck/lint | PASS |
| 2.6, 4.6, 4.7, 6.6, 6.7, 7.8, 8.5, 8.6 Manual | pending (`manual-pending`) |

## Notes
- Plan adherence: contracts match (`TogetherSession.setOutput`, `TogetherState.output/tempo`, `TogetherDeps.openMic/listenForTempo`; `TempoMeter` with speaker/headphones/off and `group`, target = the room's tempo). Only planned files touched; `LOCKED_NOTE` now says "tempo podkładu" so the sentence stays true next to the player's own tempo.
- Safety: `openMic` is called before any `await` in `setOutput`, so `getUserMedia` stays in the tap. A request counter recognises a microphone that opens after the choice went back to the speaker or after the session ended; it is stopped at once and no listener starts. Listener failure and refusal set `tempo.status` and play continues. Switching headphones to off reuses the one microphone. No audio is kept or sent; the room's style, tempo and key remain locked. A refused microphone with the backing off leaves the player with silence plus the usual explanation and the choice to return to the speaker; acceptable.
- Architecture model absent (`context/architecture/` does not exist): gate not applicable. No cross-package imports.
- Design system: reuses the shared component and existing styles, no new styles. The 390 px check is pending (manual 8.6).
- `change.md` status stays `implementing`: the Automated rows 6.4 and 8.3 are not `[x]` (e2e skipped), so rs-implement did not set `implemented`, and review sets `impl_reviewed` only from `implemented`. The archive gate is lenient on this (soft guard).
