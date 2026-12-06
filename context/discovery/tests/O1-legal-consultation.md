# O1 — Legal consultation and documents

Runs in parallel with stage 1, from the start. Source: [master-plan-v0.2.md](../wizja-2/master-plan-v0.2.md) sections 3 and 8, O1; [ADR 0004](../decisions/0004-adult-created-accounts-and-data-off-device.md). The questions are in [O1-questions-for-the-lawyer.md](O1-questions-for-the-lawyer.md).

## Question

What must be settled in law and in documents before a child's data reaches a server? First question: may a teacher add a student under 16 without the parent's consent. Possible answers to check: the teacher invites and the parent approves; or the school is the data controller under a contract.

## Test

- A consultation with a lawyer on the list of questions, and the documents that follow: terms of service, privacy policy, and a data map for four purposes: the local description of playing, the report written by a model, the recording for overdubbing, the parent and teacher view. For each purpose: what leaves the device, to whom, for how long, how to delete it.
- The owner names the lawyer (PRD v2, Open Question 1).

## Pass threshold (proposal, approved by the owner before the test starts, not after the results)

The lawyer has answered every question of the list in writing, including the first one, and the terms, the privacy policy and the data map exist in a form the lawyer has seen.

- Approved by: ______  Date: ______

## Owner

(empty until the owner names a person, and the lawyer)

## Time limit

Proposal: written answers within 3 weeks of the first meeting; the date of the first meeting is set when the lawyer is named. Until O1 passes, tests N1 and N2 and anything storing children's data on a server do not start (F2 with a model for children and F3 with recordings in the cloud included).

## Decision after a failure

If the lawyer cannot confirm that a teacher may add a student under 16: only the "teacher invites, parent approves" way is built, or accounts for children are limited to those created by a parent. If neither is possible, stage 2 is limited to adult players, and everything with children's data on a server stays out; stage 1 (no account, data on the phone) continues unaffected. If no lawyer is found by the date the owner sets, the owner decides whether stage 2 waits or goes on for adult players only.
