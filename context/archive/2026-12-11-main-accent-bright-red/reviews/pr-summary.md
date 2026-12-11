<!-- preview-link -->

**What this delivers:** The main accent colour of the app is now a bright, pure red instead of the previous orange-red. It shows on the "Graj" button, the "Zagrałem!" button and the start circle. The darker highlight tone (focus outline, today's marker) was shifted to a matching dark red so it does not clash.

**Your decision is needed on:**
- We changed the colour on the page only. The app icon (home-screen and browser tab icon) still has the old orange-red. Tell us if you want the icon recoloured too.

**Design-system check:** Text on the new red has contrast 4.7:1, which passes the readable-text standard; the dark red tone is 5.3:1 on the paper background. Only a colour value changed, so the 390px layout is unchanged; please confirm it on the preview.

**Status:** Ready to merge once you have checked the preview.

## QA brief (for the preview check)
- **Applies to browser QA:** yes
- **Preview URL / entry route:** filled by CI; `/` (home screen with the "Graj" button), plus the screen with the "Zagrałem!" button and the start circle
- **Log in as:** none, public page
- **Test data / state needed:** none; if the app asks for a profile first, complete the profile setup
- **Steps and expected result:**
  1. Open the app at a 390px wide screen -> the "Graj" button is bright red (not orange-red) with dark, readable text
  2. Open the practice screen -> the "Zagrałem!" button and the start circle are bright red with readable dark text
  3. Look at the week view and tab through buttons -> today's marker and the focus outline are a dark red that fits the new accent
- **Also check (regression):** profile setup screen decorations (they use the same red); other screens still look consistent
- **Out of scope / not verified:** app icon and favicon (still the old colour); blue and yellow accents; layout and typography
