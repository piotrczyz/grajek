<!-- preview-link -->

**What this delivers:** The first part of the new Grajek look. Every screen now sits in the new app frame, with the "/// Grajek" top bar, a "Strona główna" button that leads home, the new colours and one accent colour per mode: lime for Graj, clay for Dograj się, sky for Razem and a light page for the journal. The screens inside the frame still have their old look. They move to the new design in the next four parts, which build on this one.

**Your decision is needed on:**
- The journal's light page makes some of its old text hard to read until the journal part arrives. We recommend releasing this part together with the journal part, not on its own. Tell us if you want it released separately anyway.

## QA brief (for the preview check)
- **Applies to browser QA:** yes
- **Preview URL / entry route:** filled by CI; `/`, `/#graj`, `/#melodia`, `/#dograj`, `/#razem`, `/#dziennik`, `/#tydzien`
- **Log in as:** none, public page
- **Test data / state needed:** none
- **Steps and expected result:**
  1. Open `/` on a phone-sized screen -> a dark green full-screen frame with "/// Grajek" at the top left and "START" at the top right, about 22 px of margin on every side
  2. Open `/#graj` and `/#melodia` -> dark green frame, lime accent, a "Strona główna" button at the top right
  3. Open `/#dograj` -> dark green frame with a clay (soft orange) accent; `/#razem` -> sky blue accent
  4. Open `/#dziennik` and `/#tydzien` -> light cream page with dark text and a "Strona główna" button
  5. Tap "Strona główna" on any of these -> back to the start screen
  6. Open any route on a screen wider than 700 px -> the app is a centred card with rounded corners on a light background
- **Also check (regression):** the Graj, Dograj się, Razem and melody check sessions still start and work; the update bar still appears when a new version is out
- **Out of scope / not verified:** the new look of the screens' content (start, journal, Graj, Dograj się, Razem). Those come in the next parts. Text in the journal can be hard to read on this preview.

**Status:** Not ready: a few shared building blocks still need small fixes before the next parts can use them.
