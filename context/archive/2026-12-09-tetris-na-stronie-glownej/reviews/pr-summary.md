<!-- preview-link -->

**What this delivers:** The start screen now has a fourth big button, "Tetris", below "Razem". It opens a simple, playable Tetris game with the classic seven pieces, a next-piece preview and a lines counter. You play with the keyboard or with large on-screen buttons, can pause, start a new game after "Koniec gry", and return with "Wróć". The game saves nothing and needs no account or network.

## QA brief (for the preview check)
- **Applies to browser QA:** yes
- **Preview URL / entry route:** filled by CI; start screen `./`, game at `#tetris`
- **Log in as:** none, public page
- **Test data / state needed:** none
- **Steps and expected result:**
  1. Open the start screen on a phone-sized viewport -> "Tetris" appears below "Razem" and is tappable
  2. Tap "Tetris" -> a 10x20 board opens, pieces start to fall, "Linie" shows 0
  3. Without scrolling, check the board and all control buttons (Lewo, Obróć, Prawo, Niżej, Zrzuć, Pauza, Wróć) -> everything is visible and the buttons are comfortable to tap
  4. Tap Lewo, Prawo, Obróć, Niżej, Zrzuć -> the piece moves, rotates, and drops accordingly
  5. On a computer, press ArrowLeft/ArrowRight/ArrowUp/ArrowDown, Space and P -> move, rotate, soft drop, hard drop, pause/resume; the page does not scroll
  6. Tap "Pauza" -> pieces stop falling and the button reads "Wznów"; tap it -> play resumes
  7. Stack pieces to the top -> "Koniec gry" appears; tap "Nowa gra" -> a fresh game with 0 lines
  8. Tap "Wróć" -> the start screen returns
- **Also check (regression):** Graj and Razem still open from the start screen; "Dograj się" still shows "wkrótce"
- **Out of scope / not verified:** no score, ranking or saving by design; no sound; the automated browser test was not run in the build environment

**Status:** Ready to merge once you have checked the preview.
