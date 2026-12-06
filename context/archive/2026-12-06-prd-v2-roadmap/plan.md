# Grajek PRD v2 roadmap — Implementation Plan

## Overview
Roadmap phase of initiative issue #26 (documentation only). One docs-only increment delivers PRD v2, the decision records ADR 0003-0007, the updated glossary, the nine first-stage test cards with the lawyer question list, and a roadmap for stages 1-4 that replaces the PRD v1 roadmap. No application code is written or changed. The roadmap's slices are built in later runs of the same issue.

## Current State Analysis
- `context/prd/prd.md` is PRD v1 (practice log, 7-13 years); its Non-Goals exclude recognition, accounts, parent and teacher roles, native app and monetization (`context/prd/prd.md:126-136`). It stays unchanged.
- `context/foundation/roadmap.md` belonged to PRD v1: no `source_issue`, every row `done`. It is moved to `context/foundation/archive/2026-12-06-roadmap.md` and replaced.
- `context/discovery/decisions/` holds ADR 0001 and 0002 only; both stay unchanged.
- `context/discovery/wizja-2/master-plan-v0.2.md` (sections 1-11) is the approved direction and carries the tests F1-F4, N1, N2, T1, T2, O1 and the stages; the research files are unchanged.
- `context/discovery/glossary.md` has the PRD v1 terms only (Polish).
- No `context/discovery/tests/` folder exists; it is created for the cards.

## Desired End State
`context/prd/prd-v2.md` states the goal, main measure, three entries, snapshot, access model, stages and Non-Goals and names each v1 Non-Goal it reverses. Each decision of the issue has its own ADR; the accounts ADR says how it amends ADR 0001. Every test has a card with question, test, pass threshold marked as a proposal approved by the owner before the test, owner (empty), time limit and decision after a failure. `roadmap.md` has `source_issue: 26` and sequences stages 1-4. Everything changed is under `context/`.

### Key discoveries
- The issue is PRD-grade (numbered FR-001..FR-010, acceptance criteria, ADRs, glossary): discovery was skipped and the PRD was mapped, not re-derived (`rs-prd --auto`).
- The issue's FRs cover stages 1 and 2 only; stages 3 and 4 and the "play an answer" game needed requirements of their own (FR-011..FR-015) so every roadmap slice has a real PRD reference.
- ADR 0002 forbids a shop of rewards; the stage 4 marketplace needs the owner's reading (PRD v2 Open Question 7).

## What we're NOT doing
- Any application code, deployment or cloud change.
- Editing PRD v1, ADR 0001, ADR 0002 or anything in `context/discovery/wizja-2/`.
- Naming test owners or the lawyer (left empty for the owner), or approving any threshold.
- Presenting any demand claim as proven.

## Implementation Approach
PRD v2 is written as a brownfield PRD (11 sections of `rs-prd`) saved as `prd-v2.md`; each ADR follows the shape of ADR 0001 with sources linked to `wizja-2/`; the glossary gets a new "Wizja 2" section instead of rewriting v1 terms; test cards share one skeleton so each can be run as written; the roadmap is written with `rs-roadmap --auto --issue 26` rules, with the two decision points of the plan written as `Block: yes` unknowns so no later stage is built before the owner answers. An alternative of folding PRD v2 into `prd.md` was rejected because the issue wants v1 kept as history.

## Increments
| # | Name | Phases | Depends on | User-visible | Status | PR |
|---|---|---|---|---|---|---|
| 1 | Roadmap artifacts | 1 | — | no | in-progress | — |

## Phase 1: Roadmap artifacts
### Overview
Write the discovery, PRD, decision, test-card and roadmap artifacts of issue #26 under `context/`.

### Required changes
#### 1. PRD v2
- **File**: `context/prd/prd-v2.md`
- **Goal**: the new product definition; reverses named PRD v1 Non-Goals.
- **Contract**: brownfield PRD sections in schema order; FR ids of the issue kept; frontmatter `version: 2`.

#### 2. Decision records
- **File**: `context/discovery/decisions/0003-joy-of-playing-and-played-minutes.md`, `0004-adult-created-accounts-and-data-off-device.md`, `0005-ai-reports-from-numbers-no-chat.md`, `0006-playing-together-not-live-over-internet.md`, `0007-sheet-music-format.md`
- **Goal**: one record per decision of the issue; 0004 states how it amends ADR 0001.
- **Contract**: ADR 0001 and 0002 untouched.

#### 3. Glossary
- **File**: `context/discovery/glossary.md`
- **Goal**: add the seven terms of the issue; mark the relation of v1 terms to v2.
- **Contract**: terms Graj, Dograj się, Razem, Migawka, Raport postępu, Zagrane minuty, Narzędzie nauczyciela.

#### 4. Test cards and lawyer list
- **File**: `context/discovery/tests/README.md`, `F1-playing-with-a-backing-track.md`, `F2-snapshot-after-playing.md`, `F3-overdub.md`, `F4-together-in-one-room.md`, `N1-teacher-tool.md`, `N2-parent-view.md`, `T1-backing-track-and-microphone.md`, `T2-recognizing-notes-in-free-playing.md`, `O1-legal-consultation.md`, `O1-questions-for-the-lawyer.md`
- **Goal**: runnable cards and the questions for the lawyer.
- **Contract**: each card has Question, Test, Pass threshold (proposal, approved by the owner before the test starts), Owner (empty), Time limit, Decision after a failure.

#### 5. Roadmap
- **File**: `context/foundation/roadmap.md`, `context/foundation/archive/2026-12-06-roadmap.md`
- **Goal**: archive the PRD v1 roadmap; write the stages 1-4 roadmap with `source_issue: 26`.
- **Contract**: roadmap template of `rs-roadmap`; Backlog Handoff with `Depends on` and Ready columns.

#### 6. Change record
- **File**: `context/changes/prd-v2-roadmap/change.md`, `plan.md`, `plan-brief.md`
- **Goal**: the change folder committed with the artifacts.

### Success criteria
#### Automated
- `test -f context/prd/prd-v2.md`
- `grep -q '^source_issue: 26$' context/foundation/roadmap.md`
- Backlog Handoff has a root row: `grep -qE '^\| *[SF]-[0-9]+ *\|([^|]*\|){2} *— *\|' context/foundation/roadmap.md`
- ADR 0003 to 0007 exist: `ls context/discovery/decisions/000[3-7]-*.md | wc -l` prints 5
- Every test card has its six sections and the approval wording (loop over F1 F2 F3 F4 N1 N2 T1 T2 O1 with grep)
- Only `context/` changed and the protected files are untouched: `git diff --name-only origin/main...HEAD | grep -v '^context/'` prints nothing, and `git diff --quiet origin/main...HEAD -- context/prd/prd.md context/discovery/decisions/0001-serwer-powiadomien-z-minimalnymi-danymi.md context/discovery/decisions/0002-grywalizacja-bez-waluty-i-rankingow.md context/discovery/wizja-2` exits 0
#### Manual
- The owner reads each proposed threshold on the test cards and fills in the approval line before the test starts
- The owner confirms FR-011 to FR-015 and the user stories as a fair reading of the issue

## Testing Strategy
No code: the checks above are file-level. The reviewer reads the PRD against the issue's acceptance criteria AC-01 to AC-04.

## References
- Issue #26 (`change.md`), `context/discovery/wizja-2/master-plan-v0.2.md`, `context/prd/prd.md`, ADR 0001 and 0002.

## Progress

### Phase 1: Roadmap artifacts
#### Automated
- [x] 1.1 `test -f context/prd/prd-v2.md` — 4399268
- [x] 1.2 `grep -q '^source_issue: 26$' context/foundation/roadmap.md` — 4399268
- [x] 1.3 Backlog Handoff has a root row: `grep -qE '^\| *[SF]-[0-9]+ *\|([^|]*\|){2} *— *\|' context/foundation/roadmap.md` — 4399268
- [x] 1.4 ADR 0003 to 0007 exist: `ls context/discovery/decisions/000[3-7]-*.md | wc -l` prints 5 — 4399268
- [x] 1.5 Every test card has its six sections and the approval wording (loop over F1 F2 F3 F4 N1 N2 T1 T2 O1 with grep) — 4399268
- [x] 1.6 Only `context/` changed and the protected files are untouched (git diff checks against origin/main) — 4399268
#### Manual
- [ ] 1.7 The owner reads each proposed threshold on the test cards and fills in the approval line before the test starts
- [ ] 1.8 The owner confirms FR-011 to FR-015 and the user stories as a fair reading of the issue
