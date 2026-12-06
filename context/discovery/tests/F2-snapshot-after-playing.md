# F2 — Snapshot after playing

Stage 1. Source: [master-plan-v0.2.md](../wizja-2/master-plan-v0.2.md) section 8, F2; [ADR 0005](../decisions/0005-ai-reports-from-numbers-no-chat.md). Needs the slices S-04 (rules-only snapshot) and S-10 (snapshot written by a model).

## Question

Does a snapshot after playing make people want to play again, and does a language model give anything over rules?

## Test

Three versions in turn: (1) no snapshot, (2) a snapshot computed by rules on the phone, (3) a snapshot written by a model from the session's numbers only (no name, no recording, no free text).

- Proposal: the same group as F1, or a new group of 10-15 people; each person gets each version for one week, in a rotated order so the order does not decide the result.
- Measure: voluntary repeat attempts, that is, how many times a player starts another session on their own after the previous one ended. Proposal for the exact definition: another start of a session within 10 minutes after the end of the previous one; the owner confirms the definition before the test.
- Version 3 for children waits for O1 (the numbers leave the phone). Until then version 3 runs with adults who agree to it.

## Pass threshold (proposal, approved by the owner before the test starts, not after the results)

A snapshot (version 2 or 3) gives more voluntary repeat attempts than no snapshot (version 1). If the rules version matches the model version, the model is dropped. Proposal for "matches": the difference between versions 2 and 3 is smaller than the difference between versions 1 and 2; the owner fixes the rule before the test.

- Approved by: ______  Date: ______

## Owner

(empty until the owner names a person)

## Time limit

Proposal: 3 weeks of play (one version per week) and 1 week to write up. Calendar dates are set by the owner.

## Decision after a failure

- No version with a snapshot beats "no snapshot": build no weekly report beyond showing played minutes; show the participants what the snapshot said and ask what they would want to see instead; test one new content once; if it fails again, the snapshot is reduced to played minutes and tempo.
- Snapshot passes but the rules version matches the model: drop the model (and with it the choice of a model provider); keep the rules version.
- The model clearly wins: keep it, choose the provider after the lawyer (O1) answers, and keep the rules version as the fallback that must work without the model (ADR 0005).
