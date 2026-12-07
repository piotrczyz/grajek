<!-- preview-link -->

**What this delivers:** While the backing track plays, the Graj screen now shows which notes fit the current chord, written the way the player reads them on their own instrument. A trumpet player in C major sees D, F sharp, A over a C chord, with a line saying the written key is D major. The notes update when the chord changes and when the key is changed. Drummers see that any rhythm fits, and an instrument we do not know shows the notes as they sound, with a short note saying so. The screen only suggests: it says plainly that no note is wrong. This builds on the previous part (the backing track) and is released after it.

## QA brief (for the preview check)
- **Applies to browser QA:** yes
- **Preview URL / entry route:** filled by CI; start screen, then the "Graj" button. This part builds on the previous one; test it on this preview, which already contains the previous part (that part is checked on its own review).
- **Log in as:** none, public page
- **Test data / state needed:** none; the microphone may be refused, the hints still show
- **Steps and expected result:**
  1. Open Graj and tap "Pianino" -> the chord name "C" appears and a panel "Dźwięki do tego akordu" shows "Najlepiej pasują": C, E, G and "Pasują też": D, A, with no line about the written key
  2. Tap "Wróć", open Graj again and tap "Trąbka" -> the notes under "Najlepiej pasują" are D, Fis, A and a line "Zapis dla instrumentu Trąbka (strój B): D-dur" is shown
  3. Tap "Tonacja wyżej" -> after the next bar line the line changes to "Es-dur" and the notes change
  4. Wait for the second chord (G7) with the trumpet -> the tones become A, Cis, E, G
  5. Choose "Perkusja" -> the panel says drums have no pitches and any rhythm fits, with no notes shown
  6. On a 360 px wide phone screen -> the panel is readable and the "Skończ" button is still on the first screen height
  7. Tap "Skończ" -> the panel disappears from the end view
- **Also check (regression):** style, tempo and key buttons still work; the practice log and the note-by-note spike page still open
- **Out of scope / not verified:** whether a real trumpet, clarinet or sax player agrees with the written notes (a teacher should confirm on a phone)

**Status:** Ready to merge once you have checked the preview.
