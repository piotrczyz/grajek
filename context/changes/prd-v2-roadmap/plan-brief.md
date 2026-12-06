# Grajek PRD v2 roadmap — Plan Brief
Full plan: `context/changes/prd-v2-roadmap/plan.md` · issue text: `change.md`

## Complexity
LOW — one docs-only increment, one phase, many prose files under `context/` and no code. Skipped: rs-research (the issue and `wizja-2/` already hold the research; Jev p not asked, no code to explore), rs-frame (the issue states observations and decisions, not a cause or a fix; roadmap mode skips framing and the Jev call by definition), rs-discovery (issue is PRD-grade: numbered FRs with acceptance criteria).

## Key decisions made
| Decision | Choice | Why | Source |
|---|---|---|---|
| Discovery step | Skipped | Issue is PRD-grade (FR-001..FR-010, AC-01..AC-04, ADRs, glossary) | Auto |
| PRD file and version | `context/prd/prd-v2.md`, `version: 2`; `prd.md` untouched | Issue deliverable 1; v1 stays as history | Issue |
| PRD form | Brownfield 11-section PRD | A product with code exists; v1 reversals must be explicit | Auto |
| FR-011..FR-015 added | Play-an-answer game (must-have), stores and paid offer, sheet music library, marketplace, other countries (nice-to-have) | Roadmap needs a real PRD ref for every slice of stages 1-4; priorities follow the stage the issue puts them in | Auto |
| User stories US-01..US-08 | Mapped from the issue's product description | The PRD schema needs stories; wording by planner, flagged in Open Questions | Auto |
| Language | English prose, Polish names for Graj, Dograj się, Razem, Migawka, Raport postępu; lawyer list in Polish | rs-core §5 and the issue are English; the lawyer is Polish | Orchestrator |
| ADR slugs | `0003..0007-<slug>.md` with the issue's English slugs | Issue Decisions section | Issue |
| Glossary | New "Wizja 2" section; v1 terms kept, relation stated in the intro | v1 practice log keeps working | Auto |
| Test cards | One file per test in `context/discovery/tests/` plus README and the lawyer list; owner field empty; each threshold marked as a proposal with an approval line | Issue deliverables 4-5 and AC-03 | Issue |
| Test durations | Proposed, from the master plan where it gives one | Time limit is required on each card; owner sets dates | Auto |
| Roadmap anchors | main_goal `market-feedback`, top_blocker `external`, north star S-01 | Stage 1 exists to learn whether people play more; lawyer, provider and test owners are outside the build | Auto |
| Old roadmap | Archived to `context/foundation/archive/2026-12-06-roadmap.md`, new one `version: 2`, `source_issue: 26` | Every old row `done`, no source issue | Orchestrator |
| F-01 minutes foundation | Played minutes from microphone as the first foundation and prerequisite of S-01 | Main measure must be counted from the first session; keeps the slice graph a linear chain | Auto |
| Decision points A and B | `Block: yes` unknowns on the first slice of the stage they gate | Otherwise stage 2 and 3 slices would be built before test results | Auto |
| Blocked slices | F-02, S-10..S-19, S-21, S-22 (lawyer, model provider, T1, payment, commissioned courses) | Each carries a real unknown only the owner can answer; stage 1 slices stay buildable | Auto |
| Hard-guard check | None raised | Documentation only; no auth, payments or personal data change in code | Auto |

## Open risks & assumptions
- Thresholds and durations on the cards are proposals until the owner approves them.
- The reading of ADR 0002 for the stage 4 marketplace is open (PRD v2 Open Question 7).
- Orchestrator mode: Jev was in dry mode; no Jev answers were used.
