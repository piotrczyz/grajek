<!-- preview-link -->

**What this delivers:** With the Atlas look chosen in the journal, Graj (instrument choice, playing, the answer game, the end of a session with its snapshot) and "Sprawdź melodię" now show their Atlas design. Everything works as before, and the default Plakat look of these screens is unchanged. This builds on the first part (the look selector) and is released after it.

**Not ready yet:** two small fixes are on the way in Atlas Graj: the end-of-session screen should open from the top, and an empty box shows above the message when saving fails.

**UI checks done for this part:** the Atlas screens against the Atlas reference pages (instrument choice, playing, answer game, snapshot, melody choice, count-in, result) at 390 px, with screenshots of both looks; the Plakat screens compared with today's. Still to check by hand: 320 px width, contrast and visible focus on the steppers and choices, and the melody result when the notes are recognised. No animation was added.

## QA brief (for the preview check)
- **Applies to browser QA:** yes
- **Preview URL / entry route:** filled by CI; `/#graj`, `/#melodia`, `/#dziennik` (to choose the look). Test on this part's own preview; it already contains the first part, which is checked on its own.
- **Log in as:** none, public page
- **Test data / state needed:** a fresh browser profile; in the journal create a profile (any name, an instrument), then under "Wygląd aplikacji" choose "Atlas"; allow the microphone
- **Steps and expected result:**
  1. Open `/#graj` at 390 px -> Atlas frame, title "Graj", "Na czym grasz?" with instrument tiles, "Sprawdź melodię" and "Wróć"
  2. Tap "Gitara" -> the chord is shown large, style choices, "Tempo" and "Tonacja" steppers; "Szybciej" raises the tempo by 5, "Tonacja wyżej" changes the key
  3. Tap "Zagraj odpowiedź" -> the turn ("Posłuchaj" / "Twoja kolej!") is shown; "Koniec zabawy" hides it
  4. Play for a moment, tap "Skończ" -> "Zapisane. Zagrane: …", the snapshot ("Migawka") with its rows, "Graj jeszcze raz" and "Wróć"
  5. Open `/#melodia`, tap "Flet" -> the staff "Nuty" and the melody choices; choose "Panie Janie", tap "Start" -> count-in, then "Stop" -> the result with "Zagraj jeszcze raz" and "Zmień melodię"; "Wróć" returns to Graj
  6. Repeat steps 1, 2 and 5 at 320 px -> nothing cut off, all buttons tappable; tab through the choices and steppers -> the focus ring is visible
- **Also check (regression):** the same screens in the Plakat look (choose "Plakat" in the journal) look and work as before
- **Out of scope / not verified:** the melody result when every note is recognised (needs real playing); the other Atlas screens (other parts)

**Status:** Not ready: two small fixes in Atlas Graj are being made.
