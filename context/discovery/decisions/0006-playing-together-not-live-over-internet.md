# Playing together: one room or recording in turn, not live over the internet

Status: accepted. Date: 2026-12-06. Sources: [master-plan-v0.2.md](../wizja-2/master-plan-v0.2.md) sections 1 (decision 3), 4 and 8 (tests F3, F4); [research-nuty-multiplayer-asystent.md](../wizja-2/research-nuty-multiplayer-asystent.md) (delay thresholds, part on playing together); [master-plan.md](../wizja-2/master-plan.md) section 2 (point 2). Used by [PRD v2](../../prd/prd-v2.md).

Playing together has two modes only. **Razem (Together):** several people in one room, shared tempo, shared start, the same chords on every phone; the sound travels through the air and no audio is sent over the network. **Dograj się (Overdub):** a player records a track on top of a backing track or another person's track, and listens to the whole, so playing together happens in turn. **Playing together live over the internet is excluded**, because the one-way delay musicians tolerate (about 20-30 ms, per the research) cannot be met on phones and ordinary connections.

Test F4 settles whether Together should listen at all or only keep tempo and chords; test F3 checks that groups finish overdubbing and ask for another piece.

**Considered Options:** live play over the internet (rejected: the delay cannot be met on phones); sending audio between phones in a room (rejected: not needed, the room carries the sound, and it would add delay and data); Together as the only mode (rejected: players are rarely in one room, Overdub covers them).

**Consequences:** no low-latency audio network is built. Together needs only a shared clock, a shared start and shared chords between phones. Overdub needs recording on the phone and a way to hand a track from one person to another (by hand in stage 1, a shared library in stage 2). Every new feature must still fit the three entries.
