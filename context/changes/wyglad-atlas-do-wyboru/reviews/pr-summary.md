<!-- preview-link -->

**What this delivers:** With the Atlas look chosen in the journal, "Dograj się" now has its own Atlas screens: choosing an instrument, choosing what to record over, the settings, the count-in, recording, listening, sharing and deleting takes, and loading a friend's recording. Everything works as before; only the look changes. In the default Plakat look this screen is unchanged. This builds on the first part (the look selector) and is released after it.

**One difference to know about:** while recording, Atlas shows only the timer, the backing track and the stop button, as the Atlas design draws it; Plakat keeps showing the (locked) settings. In both looks the settings cannot be changed during a take.

**UI checks done for this part:** each Dograj state compared with its Atlas design page; screenshots of both looks at 390 px phone width; the same buttons, labels and texts as in Plakat; focus and button states come from the shared Atlas set. Still to check: 320 px width and contrast. No animation was added.

## QA brief (for the preview check)
- **Applies to browser QA:** yes
- **Preview URL / entry route:** filled by CI; `/#dziennik` (to choose the look), then `/#dograj`. Test on this part's own preview, which already contains the look selector; the selector itself is checked on its own part.
- **Log in as:** none, public page (create a profile in the journal on first visit)
- **Test data / state needed:** a fresh browser profile; create a profile in the journal (any name, an instrument), then choose "Atlas" under "Wygląd aplikacji"; allow the microphone; a short audio file on the device for the loaded-recording check
- **Steps and expected result:**
  1. Open `/#dograj` on a 390 px screen -> Atlas screen "Dograj się" with the instrument choice (if more than one) and a "Wróć" button
  2. Pick an instrument -> the choice "Do czego nagrywasz?" (Podkład / Do nagrania), the instrument and base rows, Styl, Tempo and Tonacja settings, the headphones tip and "Nagrywaj"
  3. Tap "Nagrywaj" -> a count-in, then a running timer with the backing track row and "Skończ"; the settings are not shown
  4. Tap "Skończ" -> "Nagranie zapisane", buttons "Odsłuchaj całość", "Udostępnij", "Nagraj jeszcze raz"; "Odsłuchaj całość" plays and turns into "Zatrzymaj"
  5. Reload -> the take is listed under "Nagrania"; "Usuń" then "Tak, usuń" removes it
  6. Choose "Do nagrania", tap "Wczytaj nagranie", pick an audio file -> it appears in the list, selecting it changes the title to "Dograj się: <title>"; a non-audio file shows an error
  7. Delete the loaded recording -> a confirmation with "Tak, usuń", then it is gone
  8. Repeat steps 1-2 at 320 px -> everything stays readable and tappable, focus ring visible when tabbing
- **Also check (regression):** "Dograj się" in the Plakat look (choose "Plakat" in the journal) looks and works exactly as before, including the locked settings while recording
- **Out of scope / not verified:** start, journal, Graj, Razem and the update bar in Atlas (other parts); recording quality

**Status:** Ready to merge once you have checked the preview (together with the other parts, after the first one).
