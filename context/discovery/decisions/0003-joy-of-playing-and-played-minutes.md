# Joy of playing, measured in played minutes

Status: accepted. Date: 2026-12-06. Sources: [master-plan-v0.2.md](../wizja-2/master-plan-v0.2.md) section 1 (decisions 1 and 2) and section 7; [research-nuty-multiplayer-asystent.md](../wizja-2/research-nuty-multiplayer-asystent.md). Used by [PRD v2](../../prd/prd-v2.md).

The goal of Grajek changes from regularity of practice (PRD v1) to the joy of playing an instrument. The measure of success changes from days with a logged practice to **minutes actually played per person per week**, counted from the microphone (time when the instrument is heard), not typed in and not time with the app open. The control measure is how many players come back in week 2 and week 4, because a few enthusiasts can inflate minutes alone. Grajek counts the minutes and describes what was played; it never judges improvisation as right or wrong, and when recognition is uncertain it says it could not recognize the playing instead of guessing.

**This reverses the PRD v1 Non-Goal "grading and sound recognition".** Listening to the microphone is no longer excluded. What stays excluded is grading: there are no wrong notes in improvisation, and a player is compared only with themselves (ADR 0002 stays in force).

**Considered Options:** keep regularity as the goal and add recognition as a feature (rejected: the owner wants the goal to be playing, and regularity says nothing about whether the playing was enjoyable); grade playing against sheet music (rejected: already offered by an existing app with a Polish version, so it does not differentiate, and it pulls the product towards school); count minutes typed in by the player or time with the app open (rejected: neither shows that anyone played).

**Consequences:** the microphone becomes a core input, so the quality of "instrument is heard" detection decides whether the main measure can be trusted (tests T1 and T2). The practice log of PRD v1 keeps working unchanged (FR-010). Every new feature is judged by whether it serves the joy of playing and fits the three entries.
