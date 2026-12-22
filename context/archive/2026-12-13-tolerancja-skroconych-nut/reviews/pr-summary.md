<!-- preview-link -->

**Answers to your comments:**
- Preview: the preview is rebuilt from the current state of this change, with the latest changes from the main version already included. Nothing about the behaviour was changed, so the checks below are the same as before.

**What this delivers:** On the "Zagraj i sprawdź" and "Sprawdź melodię" screens, a note played slightly shorter than written (up to a quarter shorter, e.g. to take a breath) now counts as correct. It is shown with its written length, with no grey rest after it, and is included in "Zgodnie z nutami". Every note in the "Zagrałeś" row also gets a small sign under it (✓ correct, ! rhythm off, ✗ wrong or missed, + extra), explained in the legend, so the result no longer depends on colour alone. The orange was darkened for readability. Pitch and timing rules are otherwise unchanged.

**Status:** Ready to merge once you have checked the preview.

## QA brief (for the preview check)
- **Applies to browser QA:** yes
- **Preview URL / entry route:** filled by CI; `/?spike=nuty` (hidden "Zagraj i sprawdź") and "Sprawdź melodię" from the player's "Graj" screen
- **Log in as:** none, public page
- **Test data / state needed:** a phone-width screen (390 px); play or replay one melody with microphone access, with at least one correct note, one slightly shortened note, one late note and one wrong or skipped note
- **Steps and expected result:**
  1. Open the hidden screen, play a melody and cut one note short by about a breath -> that note in "Zagrałeś" is green, drawn at the written length, with no grey rest after it, and counts in "Zgodnie z nutami"
  2. Look at the result in greyscale or a colour-blindness simulation -> correct, late, wrong and extra notes can be told apart by the sign under each note (✓ ! ✗ +)
  3. Check the signs against the next line of music and the row label -> nothing overlaps or is cut off at 390 px, and there is no sideways page scroll
  4. Open the legend -> each entry shows its sign next to the coloured dot and the text is readable
  5. Repeat on "Sprawdź melodię" -> same signs and the same legend
- **Also check (regression):** a note shortened by half or more still shows as a rhythm mistake; a wrong or skipped note is still red
- **Out of scope / not verified:** automated narrow-screen browser tests could not run in the review environment; the check above covers them
