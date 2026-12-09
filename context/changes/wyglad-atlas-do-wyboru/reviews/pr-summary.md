<!-- preview-link -->

**What this delivers:** With the Atlas look chosen, the "Razem" screen (making a room, sharing or typing its code, the countdown, playing together and the end of the session) and the "new version" bar now appear in the Atlas style. They work exactly as before, and the default Poster look did not change. This builds on the first part (the look switch) and is released after it.

**UI check before handover (design rules):**
- Compared at phone width (390 px) with the Atlas design pages for Razem: start, joined room, wrong code, countdown, playing, end.
- Same texts, buttons and order of steps as in Poster. The Poster screens were left exactly as they were.
- The "new version" bar sits below the screen as a normal strip, so it never covers a button.
- Still to check on the preview: the narrow 320 px width, readability and contrast, and the visible keyboard focus on the buttons. There is no new animation.

## QA brief (for the preview check)
- **Applies to browser QA:** yes
- **Preview URL / entry route:** filled by CI; `/#razem` and `/#razem/<code>`. Test on this PR's own preview: it already includes the look switch it builds on, which is checked on its own PR.
- **Log in as:** none, public page
- **Test data / state needed:** in the journal (`/#dziennik`), set "Wygląd aplikacji" to Atlas first. The "new version" bar shows only when a newer release is deployed while the app is open, so it may not be reachable on the preview.
- **Steps and expected result:**
  1. Open `/#razem` at 390 px -> the Atlas-style "Razem" screen with style buttons, tempo and key controls, a four-character room code, "Graj razem" and the "Masz kod?" field.
  2. Pick "Skocznie" and tap "+" next to Tempo -> the room code changes.
  3. Type "ZZZZ" in "Masz kod?" and tap "Dołącz" -> the message "Ten kod nie pasuje. Sprawdź go jeszcze raz." appears.
  4. In a second tab open `/#razem/<the code>` -> the room settings show as text only, with "Zrób własny pokój".
  5. Tap "Graj razem" in both tabs -> a countdown "Wchodzimy za … s", then the current chord, the next chord and "Takt … z 4". No setting controls are shown.
  6. Tap "Skończ" -> the end screen with "Dołącz ponownie" and "Wróć".
  7. Repeat steps 1 and 5 at 320 px -> nothing is cut off and nothing overlaps.
  8. Switch back to Plakat in the journal and open `/#razem` -> the screen looks as it did before this change.
- **Also check (regression):** the Razem screen in the Poster look; the "new version" bar in the Poster look.
- **Out of scope / not verified:** the "new version" bar in a real update (it needs a new release while the app is open); the other screens in the Atlas look, which come in their own parts.

**Status:** Ready to merge once you have checked the preview.
