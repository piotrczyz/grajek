<!-- preview-link -->

**What this delivers:** The journal gets a new "Wygląd aplikacji" section where you choose between the current look (Plakat, the default) and the new Atlas look. The choice applies at once, without reloading or losing what is open on the screen, and is remembered on the device. The current look is unchanged. This is the first part: the screens get their Atlas look in the next parts, so until then Atlas shows only the new frame around today's screens.

**Your decision is needed on:**
- We recommend merging this part together with the next four, so users never see the half-finished Atlas look. Tell us if you would rather release this part on its own.

**UI checks done for this part:** the selector against the Plakat standard (colours, type, spacing, rounded border, yellow selected state, visible focus ring); the phone width of 390 px; screenshots of the start screen and the journal in both looks, compared with the Atlas reference. Still to check: 320 px width and contrast of the selector. No animation was added.

## QA brief (for the preview check)
- **Applies to browser QA:** yes
- **Preview URL / entry route:** filled by CI; `/#dziennik` (journal), `/` (start)
- **Log in as:** none, public page (create a profile in the journal on first visit)
- **Test data / state needed:** a fresh browser profile; create a profile in the journal (any name, an instrument) to see the journal sections
- **Steps and expected result:**
  1. Open the start page on a phone-size screen (390 px) with nothing stored -> the app looks exactly as before (Plakat), with no visible delay
  2. Go to the journal and scroll to "Wygląd aplikacji" -> two choices, "Plakat" (marked "domyślny", selected) and "Atlas"
  3. Tap "Zagrałem!", then choose "Atlas" -> the page switches to the dark green Atlas frame at once, the journal stays where it was and the open log panel is still open
  4. Reload the page -> it opens in Atlas again
  5. Open the start page, "Dograj się" and "Razem" in Atlas -> the frame colour and the label in the top bar change per section
  6. Back in the journal choose "Plakat" -> the old look returns everywhere
  7. Repeat step 2 at 320 px width -> the two choices stay readable and tappable; move between them with the arrow keys -> the focus ring is visible
- **Also check (regression):** start page, Graj, Dograj się, Razem, weekly report and the "new version" bar in the Plakat look
- **Out of scope / not verified:** the Atlas look of the screens themselves (next parts); in Atlas the screens still show their old content, some of it hard to read on the dark frame

**Status:** Ready to merge once you have checked the preview (together with the next parts, as recommended above).
