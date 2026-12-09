<!-- preview-link -->

**What this delivers:** With the Atlas look chosen, the start screen, the weekly report, profile creation and the whole journal (logging a practice, the week, the weekly goal, badges, the progress card, played minutes, practice time, the month, instruments, reminders and notifications) now show their Atlas design instead of the old content inside the Atlas frame. The Plakat look stays exactly as it was, and switching looks keeps what you have open. This builds on the previous part and is released after it.

**UI checks done for this part:** the Atlas screens against the Atlas reference pages (screenshots of both looks at 390 px); the journal scrolls to its last section at 390 px and 320 px; the Plakat screens unchanged; no animation was added. Still to check: legibility and contrast of the Atlas cards, the visible focus ring when moving through the journal with the keyboard, and the 320 px width of each Atlas card.

## QA brief (for the preview check)
- **Applies to browser QA:** yes
- **Preview URL / entry route:** filled by CI; `/` (start), `/#dziennik` (journal), `/#raport` (weekly report). Test on this part's own preview; it already contains the previous part, which is checked on its own.
- **Log in as:** none, public page (create a profile in the journal on first visit)
- **Test data / state needed:** a fresh browser profile; in the journal create a profile (any name, "Gitara"), then choose "Atlas" in "Wygląd aplikacji"
- **Steps and expected result:**
  1. On a 390 px screen open the start page in Atlas -> "Jak dziś gramy?" with the big "Graj" card, the "Dograj się" and "Razem" tiles, this week's strip and the "Dziennik ćwiczeń" and "Raport tygodnia" buttons, as on the Atlas home reference
  2. Open "Raport tygodnia" -> the report in Atlas, with "Strona główna" leading back
  3. In a fresh profile open the journal in Atlas -> the profile form in Atlas; fill in a name, pick "Gitara", tap "Gotowe" -> the Atlas journal opens
  4. Tap "Zagrałem!", choose "60 min", tap "Zapisz" -> "Super! Zapisane.", today is marked in the week strip, the weekly goal counts one day
  5. Scroll down the whole journal -> every card (goal, badges, progress card, played minutes, practice time, month, instruments, reminders, notifications, look selector) is reachable and matches its Atlas reference
  6. Open "Mój miesiąc" and "Moje instrumenty" -> the month calendar and the instrument list open in Atlas
  7. Tap "Zagrałem!", choose "60 min", then switch to "Plakat" and back to "Atlas" -> the log panel is still open with 60 min chosen
  8. Open "Moje instrumenty", tap "Dodaj instrument", choose "Inny" and type a name, then switch to "Plakat" and back to "Atlas" -> the form is still open with "Inny" and the typed name
  9. Repeat steps 1 and 5 at 320 px -> nothing is cut off and everything stays tappable
- **Also check (regression):** the same screens in the Plakat look (start, journal, report, profile creation) look exactly as before
- **Out of scope / not verified:** Graj, melody check, Dograj się, Razem and the "new version" bar in Atlas (other parts)

**Status:** Ready to merge once you have checked the preview.
