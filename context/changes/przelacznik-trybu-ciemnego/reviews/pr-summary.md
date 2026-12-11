<!-- preview-link -->

**What this delivers:** The groundwork for a dark look of Grajek: all screens now take their colours from one shared set, and a dark colour set is prepared. Nothing switches yet, so the app looks the same as before; the sun/moon button in the header comes in the next part. This part is released first; the next one builds on it.

**Your decision is needed on:**
- In the dark look, the thick outlines and hard shadows of buttons and tiles are black, as on the Graj screen. On the dark background they will hardly show. Tell us if you want them lighter.

**What was checked:** colours follow the design rules; text contrast of the dark colours was calculated and is fine. Not yet checked on screen at 390 px and narrower, nor focus rings and screenshots (no browser available here); this is covered in the next part, which adds the button.

**Status:** Ready to merge once you have checked the preview.

## QA brief (for the preview check)
- **Applies to browser QA:** yes
- **Preview URL / entry route:** filled by CI; `/` (start), `#dziennik`, `#profil`, `#raport`. This is the first part of two; the dark look cannot be switched on from the page yet, so this check is a regression check of the light look.
- **Log in as:** none, public page
- **Test data / state needed:** none; for `#dziennik` create a profile first (name, instrument)
- **Steps and expected result:**
  1. Open the start screen at 390 px width -> poster look as before: light paper, white panels, week staff with notes, red play button, readable text
  2. Open the dziennik, creating a profile when asked -> form fields have white backgrounds and dark text, readable, same look as before
  3. Open profil and raport -> same light look, nothing unreadable
  4. Check Graj, Dograj and Razem -> dark, blue and yellow screens look as before
  5. Tab through buttons on the start screen -> a focus ring is visible
- **Also check (regression):** update bar at the bottom when a new version is available (its button is now the brand yellow, text dark); 320 px width on the start screen
- **Out of scope / not verified:** dark look (not switchable until the next part); the hidden test page `?spike=nuty`
