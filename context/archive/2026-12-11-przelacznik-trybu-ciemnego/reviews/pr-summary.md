<!-- preview-link -->

**What this delivers:** Grajek now has a dark look. A round sun/moon button in the header of the start screen switches between light and dark. Until you press it, the app follows your phone's or computer's setting; once you press it, your choice is remembered on that device. The right look shows from the first moment, without a flash. This builds on the previous part and is released after it.

**Your decision is needed on:**
- In the dark look, the thick outlines and hard shadows of buttons and tiles are black, as on the Graj screen, so on the dark background they hardly show (the fills and text still do). Tell us if you want them lighter.

**UI check (both themes):** colours come from the shared colour roles, text contrast of the dark colours was calculated and is fine (4.5:1 or better), the button has a 44 px touch area, a visible focus ring from the existing style, and only a 100 ms colour change, no other motion. Not yet seen on screen at 390 px and 320 px, and no screenshots: no browser was available here, so please check the points below on the preview.

**Status:** Ready to merge once you have checked the preview.

## QA brief (for the preview check)
- **Applies to browser QA:** yes
- **Preview URL / entry route:** filled by CI; `/` (start screen), then `#dziennik`, `#profil`, `#raport`. This is the second part; this preview already contains the first part, which is checked on its own page.
- **Log in as:** none, public page
- **Test data / state needed:** a fresh browser with no saved choice; for `#dziennik` create a profile first (name, instrument); try once with a long name for the profile pill
- **Steps and expected result:**
  1. Open the start screen with the device set to light -> light look, a moon button next to the profile pill
  2. Press the moon button -> the whole screen turns dark (dark paper, dark panels, white text), the button shows a sun, and it is easy to see and press (about 44 px)
  3. Reload the page, also with the network off -> it stays dark, no flash of the light look
  4. Press the sun -> light look again, and it stays light after reload even if the device is set to dark
  5. Switch the device to dark with nothing chosen yet (fresh browser) -> the app opens dark by itself
  6. In dark, open dziennik (with a profile), profil and raport -> all text readable, no white boxes, form fields legible
  7. At 390 px and 320 px, in both looks -> the header does not overflow or overlap, also with a long profile name; Tab to the button shows a clear focus ring
  8. From dark, open Graj and come back -> the app is still dark; Graj, Dograj and Razem keep their own night, blue and yellow looks
- **Also check (regression):** the update bar at the bottom when a new version is available; light look of all screens unchanged
- **Out of scope / not verified:** the hidden test page `?spike=nuty` (always light); the installed-app icon and splash colours stay light
