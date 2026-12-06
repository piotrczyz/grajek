<!-- IMPL-REVIEW-REPORT -->
# Implementation Review: Grajek PRD v2 roadmap

**Plan**: context/changes/prd-v2-roadmap/plan.md   **Scope**: full plan (increment 1 of 1)   **Date**: 2026-12-06
**Round**: 1   **Verdict**: APPROVED   **Findings**: 2

Documentation-only increment (23 files, all under `context/`), reviewed inline: no code, no build, no evidence subagents (rs-core §11). Diff read against `origin/main...HEAD`, which includes the plan commit.

## Verdicts
| Dimension | Verdict |
|---|---|
| Plan Adherence | PASS |
| Scope Discipline | PASS |
| Safety & Quality | PASS |
| Architecture | PASS (no `context/architecture/model.c4`; gate not applicable) |
| Pattern Consistency | PASS |
| Success Criteria | PASS |

## Issue acceptance criteria
- **AC-01 PASS.** `context/prd/prd-v2.md` states goal, main measure, three entries, snapshot, access model, stages and Non-Goals. `## Non-Goals` (`prd-v2.md:246-258`) maps all nine PRD v1 Non-Goals (`prd.md:126-136`) to Reversed / Reversed from stage 2 / Reversed conditionally / Reversed from stage 3 / Kept / Still out. Every reversal is named.
- **AC-02 PASS.** ADR 0003-0007 exist, one per decision of the issue. ADR 0004 carries "Amends ADR 0001" in its header and a section "How this amends ADR 0001" (stays valid for use without an account; no longer holds for account holders; anonymous notification registry unchanged).
- **AC-03 PASS.** F1 F2 F3 F4 N1 N2 T1 T2 O1 each have Question, Test, Pass threshold (heading says "proposal, approved by the owner before the test starts, not after the results" plus an `Approved by: ___ Date: ___` line), Owner (empty), Time limit, Decision after a failure. `README.md` and the lawyer question list (`O1-questions-for-the-lawyer.md`) accompany them.
- **AC-04 PASS.** `git diff --name-only origin/main...HEAD | grep -v '^context/'` prints nothing; `git diff --quiet` on `context/prd/prd.md`, ADR 0001, ADR 0002 and `context/discovery/wizja-2` exits 0.
- **Roadmap vs source_issue 26 PASS.** `roadmap.md` frontmatter `source_issue: 26`, `prd_version: 2`; Backlog Handoff has 22 rows (F-01, F-02, S-01 to S-22) with root rows F-01 and F-02; Change IDs do not collide with `context/archive/`; the PRD v1 roadmap is preserved at `context/foundation/archive/2026-12-06-roadmap.md`. Stage 1 chain F-01 -> S-01 is ready; stage 2-4 rows carry `Block: yes` unknowns (decision points A and B, legal consultation O1, model provider, payment, courses, first country), so no later stage can be picked up before the owner answers.

## Automated criteria (run locally)
| # | Command | Result |
|---|---|---|
| 1.1 | `test -f context/prd/prd-v2.md` | PASS |
| 1.2 | `grep -q '^source_issue: 26$' context/foundation/roadmap.md` | PASS |
| 1.3 | root-row grep on Backlog Handoff | PASS |
| 1.4 | `ls context/discovery/decisions/000[3-7]-*.md \| wc -l` | PASS (5) |
| 1.5 | six sections and approval wording on nine cards | PASS (checked every card heading list and the approval phrase) |
| 1.6 | only `context/` changed; protected files untouched | PASS |

Build / typecheck: none exists for a documentation-only change; nothing SKIPPED.

Manual rows 1.7 (owner approves thresholds) and 1.8 (owner confirms FR-011..FR-015 and user stories) stay pending for the owner; they are not verifiable from the diff and are carried as `manual-pending`.

## Findings
### F1 — F4 card has an outcome reading, not numbers
- **Severity**: OBSERVATION
- **Impact**: LOW
- **Dimension**: Plan Adherence
- **Location**: context/discovery/tests/F4-together-in-one-room.md:14-19
- **Detail**: The issue defines F4 as an outcome ("whether the mode listens at all or only keeps tempo and chords"), not a pass mark. The card writes a three-way reading and says the test owner proposes the numbers and the owner approves them before the test. This is faithful to the issue and does not invent a threshold.
- **Fix**: none.
- **Decision**: ACCEPT: matches the issue; the approval line is present.

### F2 — Lawyer question list is in Polish
- **Severity**: OBSERVATION
- **Impact**: LOW
- **Dimension**: Pattern Consistency
- **Location**: context/discovery/tests/O1-questions-for-the-lawyer.md
- **Detail**: Everything else under `context/` is English; this one file is Polish because it is meant to be pasted to a Polish lawyer (O1). The same applies to the existing Polish v1 artifacts and glossary terms.
- **Fix**: none.
- **Decision**: ACCEPT: deliberate (audience is a Polish lawyer); the PRD and roadmap say what it is for.

## Guards
- `manual-pending`: 1.7 thresholds approved by the owner before each test; 1.8 owner confirms FR-011..FR-015 and the user stories.
- No `decision-to-verify`, `build-skipped`, `out-of-plan-files` (files in diff match the plan's list; `context/foundation/archive/` and the change folder are planned), or `adaptation` guard.
- Open stack questions: none (`context/foundation/tech-stack.md` `## Open Stack Questions` says "None.").
