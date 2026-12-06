# AI reports from numbers, no chat

Status: accepted. Date: 2026-12-06. Sources: [master-plan-v0.2.md](../wizja-2/master-plan-v0.2.md) sections 1 (decision 4), 3, 8 (test F2) and 10 (decision 5); [research-rynek-monetyzacja.md](../wizja-2/research-rynek-monetyzacja.md) (provider terms for under-18 users). Used by [PRD v2](../../prd/prd-v2.md).

AI is used from stage 1, but **only to write snapshots and weekly progress reports from the numbers of a session** (minutes, tempo, notes and scale used, change since last time). There is no chat with an assistant. The model receives only numbers: no name, no recording and no free text. **A rules-only report must work without the model**: the report is first computed by rules on the phone, and the model only rewrites it in words. Every report is clearly marked as written by a program.

Test F2 decides whether the model is kept: three versions are tried in turn (no report, rules-only, written by a model); if the rules match the model, the model is dropped and the product keeps the rules.

**Considered Options:** an AI assistant with chat for every player (rejected by the owner: no chat; also the legal and safety burden with minors is much higher); no AI at all (rejected: the owner wants AI from the first stage, as reports); a model that sees the recording (rejected: personal data and children's voices, and not needed to describe numbers).

**Consequences:** the choice of provider is open, because one provider's terms exclude apps likely to be used by people under 18, while the others allow them with safeguards (Open Question 3 of PRD v2). A model call sends numbers off the phone, so for players without an account it needs an explicit decision, and for children it waits for O1. The report text must be useful without the model, so the rules version is built first.
