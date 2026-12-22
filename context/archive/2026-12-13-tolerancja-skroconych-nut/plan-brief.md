# Tolerancja skróconych nut — Plan Brief
Full plan: `context/changes/tolerancja-skroconych-nut/plan.md` · issue text: `change.md`

## What & why
In the hidden "Zagraj i sprawdź" screen (`?spike=nuty`, shared with "Sprawdź melodię"), a note shortened by up to 25% must count and look correct, and note status must not rely on colour alone.

## Starting point
Grading already accepts a duration diff of 1 eighth either way (`compare.ts:20-23`), so the notes in the issue are already green; the visible defect is the played row drawing a shorter note plus a grey rest (`staffModel.ts:121-135`). Status is colour only and the yellow is 2.94:1 on white.

## Complexity
MEDIUM — one increment, three phases, about ten source files across grading, staff model, drawing and two screens, no schema or contract change. Skipped: rs-research (issue is spec-complete and the code was read directly; Jev unavailable, dry mode), rs-frame (observation and scope are explicit; the one stated cause, "grading too strict", was checked against the code and corrected in Starting point; Jev unavailable, dry mode).

## Key decisions made
| Decision | Choice | Why | Source |
|---|---|---|---|
| AC-03 vs today's grading (50% quarter is already green) | Keep the ±1 eighth rule, add an explicit >= 75% rule on top; the 50% quarter stays graded and drawn as today | "graded as today", "orange rules unchanged" (`change.md` AC-03, Constraints); the ±1 rule already accepts 2→1 (`compare.ts:110-116`) | Consult |
| Measuring 75% | Unrounded length via optional `QuantizedNote.exactEighths`, fallback `durationEighths` | `quantize` rounds (`quantize.ts:19`), so 1.5 eighths is not representable; optional keeps hand-built test notes valid | Auto |
| Which notes are drawn at reference duration | Only tolerated shortenings (>= 75% and shorter) | Issue scope item 2 says "such a note"; keeps the 50% case and long notes as today | Issue |
| Where the rule lives | `compare.ts` exposes `durationTolerated` per reference entry; staff model only reads it | One place for the rule; the staff has no BPM | Auto |
| Non-colour cue | Glyph under each played-row item (ok, orange, error, extra) plus the same glyphs in both legends | Issue left the form open ("builder chooses"); text glyphs are testable and need no pattern fills in VexFlow | Issue / Auto |
| 3:1 contrast | Darken yellow #ca8a04 → #a16207; green, red, grey already pass | Computed on #FFFFFF: 2.94 fails, others 3.30-4.83 pass | Auto |
| Shared screens | The change applies to both the spike and "Sprawdź melodię" | They share `Staff`, `staffModel` and the legend pattern (`MelodyCheckScreen.tsx:319,362`); a fork would drift | Auto |
| Telemetry | Untouched | `record.ts` reads raw durations/offsets only; `v: 1` stays valid | Issue |
| Areas | A1 `sprawdz-melodie-ocena`, one increment | Orchestrator's split, builds on none | Orchestrator |

## Scope
In: the four scope items of the issue. Out: onset tolerance, pitch grading, telemetry, PRD non-goal.

## Increments at a glance
| # | Delivers | Depends on | User-visible | Key risk |
|---|---|---|---|---|
| 1 | Tolerance, drawing and glyph cue | — | yes | Glyph row colliding with the next system on a 390 px screen |

## Phases at a glance
| Phase | Increment | Delivers | Key risk |
|---|---|---|---|
| 1 | 1 | 75% rule in `compare` | Float edge at exactly 75% |
| 2 | 1 | Reference-duration drawing, yellow colour | Keeping both rows at 8 eighths per bar |
| 3 | 1 | Glyphs in `Staff`, legends, e2e | Layout of the glyph row |

## Open risks & assumptions
- decision-to-verify: AC-03 reads "not tolerated", yet a quarter played as an eighth is green today; the plan keeps it as today. If the owner wants it orange, the shortening side of the rule must be replaced by the ratio rule.
- The glyph set (`✓ ! ✗ +`) is a builder's choice the owner reviews on the PR.
- A 50% green quarter is still drawn as an eighth plus a rest, which may look inconsistent with its green status.

## Success criteria (summary)
`pnpm test`, `pnpm lint && pnpm typecheck`, `pnpm build` and the two narrow-screen e2e specs pass; manual: statuses distinguishable in greyscale at 390 px.
