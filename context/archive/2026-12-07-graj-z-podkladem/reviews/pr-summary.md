<!-- preview-link -->

**What this delivers:** Opening Grajek now shows one start screen with Graj, Dograj się and Razem (the last two are marked "wkrótce"), plus a link to the practice log. Tap Graj, tap your instrument and a backing track made from chords starts straight away, with no sign-up. While it plays you can change the style (three to choose from), the tempo and the key. The microphone counter runs alongside and the minutes you actually play are saved on the phone. The starter piece is one public-domain melody and can be swapped later without touching the app logic.

This builds on the previous part (the played-minutes counter) and is released after it.

**Your decision is needed on:**
- The microphone may sometimes count the speaker's backing track as your playing, and very quiet playing next to the speaker may not be counted. We kept the existing detection unchanged and mark each such session so it can be told apart. Tell us if you want wired headphones suggested or the detection retuned once you have tried it on a real phone.

## QA brief (for the preview check)
- **Applies to browser QA:** yes
- **Preview URL / entry route:** filled by CI; start screen at the root route, Graj opens from its button, practice log from its link. This PR's own preview already contains the previous part, which is checked on its own PR.
- **Log in as:** none, public page
- **Test data / state needed:** none; allow microphone access when asked (the browser QA agent may use a fake microphone)
- **Steps and expected result:**
  1. Open the app -> start screen shows Graj, Dograj się and Razem, the last two disabled and marked "wkrótce", and a "Dziennik ćwiczeń" link
  2. Tap Graj, then any instrument button -> within a few seconds the session screen shows a chord and the backing track starts
  3. Change style, then tempo with the - / + buttons, then key -> each displayed value changes and the music goes on without stopping
  4. Tap Stop -> a message says either that the session was saved with its minutes or that no playing was heard
  5. Open "Dziennik ćwiczeń" -> the practice log looks as before and has a "Strona główna" button that returns to the start screen
  6. Reload the page while on the practice log -> it stays on the practice log
- **Also check (regression):** the practice log (profile, logging a session, week total), the hidden `?spike=nuty` page, the reminder notification target now opening the practice log
- **Out of scope / not verified:** how the backing sounds on real speakers, whether it is too loud, and whether speaker sound is counted as playing; first sound timing on a low-end phone; the installed home-screen app (all need a real phone)

**Status:** Ready to merge once you have checked the preview.
