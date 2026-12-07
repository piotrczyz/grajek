<!-- preview-link -->

**What this delivers:** Players in the same room can now play to one shared backing track, each on their own phone. One person picks the style, tempo and key and gets a short room code (and a link); the others type the code or open the link. Everyone enters on the same bar, hears the same chords, and sees the current and next chord. Nothing is recorded, no microphone is used and nothing is sent over the network. This builds on the previous part (Graj with a backing track) and is released after it.

**Your decision is needed on:**
- Together only leads for now, as you asked: it does not listen. Phone clocks decide the shared start, so please try it on 2-3 real phones and tell us whether the beat stays together; that tells us if a time server is needed later.

**Status:** Not ready: a damaged room link can blank the app; this is being fixed before the preview check.

## QA brief (for the preview check)
- **Applies to browser QA:** yes
- **Preview URL / entry route:** filled by CI; start screen, then the `Razem` entry (`#razem`); a room link looks like `#razem/<code>`. This part builds on the previous one and the test runs on this PR's own preview, which already contains it; Graj itself is checked on its own PR.
- **Log in as:** none, public page
- **Test data / state needed:** none; for steps 3-4 open a second browser tab on the same preview
- **Steps and expected result:**
  1. Open the start screen -> `Razem` can be tapped and says it is for a room full of players; `Dograj się` still says "wkrótce"
  2. Tap `Razem`, choose a style, change the tempo and key -> a 4-character room code and a share or copy-link button appear, the code changes with the settings
  3. In a second tab open the preview with `#razem/<code>` (or type the code into "Masz kod?" and tap "Dołącz") -> the same code and the same style, tempo and key are shown, not editable
  4. Type a wrong code (e.g. one changed character) -> "Ten kod nie pasuje. Sprawdź go jeszcze raz."
  5. Tap "Graj razem" in both tabs within a few seconds -> "Wchodzimy za N s", then music starts and shows the chord now, the next chord and "Takt N z 4"; style, tempo and key cannot be changed while playing
  6. Tap "Skończ" -> the sound stops and "Dołącz ponownie" and "Wróć" appear
- **Also check (regression):** the start screen and Graj still open and play; the practice log still works
- **Out of scope / not verified:** whether real phones stay on the same beat (needs 2-3 phones in one room), and how iOS Safari starts the sound
