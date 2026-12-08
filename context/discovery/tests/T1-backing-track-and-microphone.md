# T1 — Backing track and microphone at the same time

Stage 1. The most important technical risk of this direction. Source: [master-plan-v0.2.md](../wizja-2/master-plan-v0.2.md) section 8, T1; [research-natywna-vs-pwa.md](../wizja-2/research-natywna-vs-pwa.md) section 6 (tests D and E, and the decision tree in section 5). Needs a test build with a backing track and microphone (slices F-01, S-01), or a bare test page.

## Question

Can the installable web app play a backing track and listen to the microphone at the same time on real phones, or is a native wrapper or a native audio module needed?

## Test

Tests D and E of the research report, on 1 iPhone and 2-3 Android phones (the report recommends a wider set of devices if available):

- **D, backing track:** the backing track plays from the phone speaker while the player plays, then the same with wired headphones. Count falsely detected notes. Bluetooth headphones are treated as not supported for listening to the player.
- **E, life cycle:** 10 cold starts of the installed web app: how many times the microphone question appears; 30 seconds in the background and back; a phone call in the middle; the mute switch; where and how loudly the backing track plays while the microphone is on (on the iPhone in particular).
- If the installed web app fails, repeat D and E in a bare native wrapper.

## Pass threshold (proposal, approved by the owner before the test starts, not after the results)

The thresholds are those proposed in the research report (they come from no standard):

- **The installable web app is enough:** D with falsely detected notes below 2%; E with the microphone question at most once, return without reloading, backing track audible from the speaker.
- **Conditional:** D at 2-5% (wired headphones required); E needs a tap on "start" again.
- **Not enough:** D above 5% even with wired headphones, or E asks at every start or the backing track goes silent or to the call speaker.

Outcome of the test: the installable web app is enough / a native wrapper is needed / a native audio module is needed.

- Approved by: ______  Date: ______

## Owner

(empty until the owner names a person)

## Time limit

Proposal: 1 week of device testing and write-up. Calendar dates are set by the owner.

## Decision after a failure

A failure is the finding, not a stop. If the web app fails and a native wrapper passes, stage 3 packaging uses the wrapper. If the wrapper fails as well, a native audio module is needed and stage 3 is re-planned (cost and time are re-estimated by the owner before any store work starts). If D fails only without headphones, the app asks for wired headphones when it detects a backing track and a microphone together. Until T1 is answered, the stage 3 packaging slice stays blocked.
