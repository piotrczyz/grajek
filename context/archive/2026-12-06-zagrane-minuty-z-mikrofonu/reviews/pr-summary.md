<!-- preview-link -->

**What this delivers:** A new "Zagrane minuty" card on the home screen. The player taps "Zacznij grać", plays any instrument, sees "Słyszę, że grasz" while the app hears it, and taps "Skończ". The app counts only the time something was actually played, saves it on the phone, and shows the minutes of this week and last week, also after a reload and offline. If no playing was heard, nothing is saved and the app says so. Nothing leaves the phone and nothing is graded.

**Your decision is needed on:**
- How sensitive the "I hear you playing" detection should be is a first guess. Please try it with a real instrument and with talking in a quiet room and tell us if it counts too much or too little; we tune it from your answer.

## QA brief (for the preview check)
- **Applies to browser QA:** yes
- **Preview URL / entry route:** filled by CI; home screen `/` after creating a profile
- **Log in as:** none, public page (create a profile with any name and instrument)
- **Test data / state needed:** none; allow the microphone when the browser asks
- **Steps and expected result:**
  1. Open the home screen and find the "Zagrane minuty" card -> it shows "Ten tydzień" and "Poprzedni tydzień" with "0 minut"
  2. Tap "Zacznij grać" and allow the microphone -> the button changes to "Skończ" and the text "Czekam na granie" with a running clock appears
  3. Play an instrument near the phone for about 30 seconds -> the text changes to "Słyszę, że grasz" and the played time grows
  4. Tap "Skończ" -> the card says "Zapisane. Zagrane: ..." and "Ten tydzień" shows the new minutes
  5. Reload the page, then repeat with no network -> the minutes are still shown
  6. Tap "Zacznij grać", stay silent for 10 seconds, tap "Skończ" -> the card says no playing was heard and nothing is saved
  7. Deny the microphone when asked -> a clear message about microphone access appears and nothing is saved
- **Also check (regression):** the practice log, weekly goal and month cards on the home screen work as before
- **Out of scope / not verified:** playing together with a backing track (not part of this step); a browser cannot play a real instrument, so step 3 needs a real phone with an instrument

**Status:** Ready to merge once you have checked the preview.
