<!-- preview-link -->

**Co to daje:** Na ekranie Graj, gdy gra podkład, jest nowy przycisk „Zagraj odpowiedź”. Po jego włączeniu aplikacja na przemian, takt po takcie, gra krótką frazę z dźwięków pasujących do akordu („Posłuchaj…”), a potem zostawia takt graczowi („Twoja kolej! Odpowiedz po swojemu”). Aplikacja nie słucha odpowiedzi i jej nie ocenia: nie ma punktów, wyniku ani „dobrze/źle”, a ekran mówi wprost, że nie ma dobrych ani złych odpowiedzi. Podkład, podpowiedzi dźwięków i liczenie minut działają jak dotąd. Ta część opiera się na poprzedniej (podpowiedzi dźwięków do akordu) i trafia do aplikacji po niej.

## QA brief (for the preview check)
- **Applies to browser QA:** yes
- **Preview URL / entry route:** filled by CI; ekran startowy, potem przycisk „Graj”. Ta część opiera się na poprzednich; testujemy ją na podglądzie tej zmiany, który już je zawiera (poprzednie części są sprawdzane osobno).
- **Log in as:** none, public page
- **Test data / state needed:** none; mikrofon można odrzucić, zabawa i tak działa
- **Steps and expected result:**
  1. Otwórz Graj i wybierz „Gitara” -> gra podkład i widać nazwę akordu „C”
  2. Stuknij „Zagraj odpowiedź” -> przycisk zmienia się na „Koniec zabawy”, pojawia się duży napis „Posłuchaj…” i zdanie „Nie ma dobrych ani złych odpowiedzi.”
  3. Poczekaj kilka sekund -> aplikacja gra krótką frazę, potem napis zmienia się na „Twoja kolej! Odpowiedz po swojemu”, a po kolejnym takcie znowu „Posłuchaj…” z nową frazą
  4. Zagraj coś albo milcz w swojej kolejce -> na ekranie nie pojawia się żadna reakcja ani ocena
  5. Na telefonie: fraza jest wyraźnie słyszalna ponad podkładem, ale nie jest ostra
  6. Na ekranie o szerokości 360 px -> przycisk zabawy i napis mieszczą się, a „Skończ” jest nadal na pierwszym ekranie
  7. Stuknij „Koniec zabawy” -> napisy zabawy znikają, podkład gra dalej; potem „Skończ” -> zwykły widok końca
- **Also check (regression):** styl, tempo i tonacja nadal działają w trakcie zabawy; podpowiedzi dźwięków zmieniają się z akordem; dziennik ćwiczeń i ekran startowy otwierają się jak dotąd
- **Out of scope / not verified:** czy przy włączonej zabawie i milczącym graczu przez minutę na prawdziwym telefonie nie przybywa zagranych minut; czy dziecko odbiera zabawę jak muzyczną rozmowę (do sprawdzenia przez nauczyciela na telefonie)

**Status:** Jeszcze nie gotowe: poprawiamy drobny błąd, przez który po szybkim wyłączeniu i ponownym włączeniu zabawy napis może przez chwilę pokazywać złą kolejkę.
