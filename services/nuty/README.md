# Nuty ze zdjęcia: serwer odczytu

Mały serwer, który zamienia zdjęcie drukowanych nut na MusicXML ([ADR 0007](../../context/discovery/decisions/0007-sheet-music-format.md), [ADR 0008](../../context/discovery/decisions/0008-sheet-music-photo-read-on-own-server.md)). Korzysta z niego ekran „Moje utwory” (`#utwory`, `src/utwory/`), na razie bez wejścia z menu.

## Droga zdjęcia

Telefon rozmawia tylko z funkcją `api`. Reguły (`storage.rules`, `firestore.rules`) odmawiają wszystkim dostępu do Storage i Firestore, a ten serwer przyjmuje wywołania tylko od konta funkcji.

1. `PUT /api/nuty/{id}` (treść to zdjęcie, nagłówek `X-Device-Id`): funkcja `api` rezerwuje w Firestore wpis `nutyReads/{id}` (w tej samej transakcji nalicza limity), po czym zapisuje zdjęcie w Storage i oznacza wpis jako gotowy do odczytu. Odpowiedź `202`. Numer `id` to losowy UUID wymyślony przez telefon i jedyny klucz do wyniku.
2. Zapisane zdjęcie uruchamia funkcję `readSheetMusic`: wysyła zdjęcie do tego serwera, zapisuje MusicXML we wpisie i kasuje zdjęcie, także gdy odczyt się nie udał. Wynik odczytu usuniętego w międzyczasie przepada, nawet gdy ten sam `id` posłużył już do nowego zdjęcia.
3. `GET /api/nuty/{id}`: `{"status":"pending"}`, `{"status":"done","musicxml":"…"}` albo `{"status":"failed","reason":"no-notes"}` (też `bad-image`, `too-long`, `failed`).
4. `DELETE /api/nuty/{id}`: telefon kasuje wpis po odebraniu wyniku. Nieodebrany wpis wygasa po dobie. Gotowy utwór zostaje tylko na telefonie.

Limity: 10 zdjęć na godzinę z jednego urządzenia i 200 na dobę razem, żeby nikt nie nabił rachunku. Bez ustawionego `NUTY_READER_URL` funkcja odmawia przyjęcia zdjęć (`503`).

## Co ten serwer robi ze zdjęciem

- Zdjęcie trafia do pamięci i do jednego katalogu tymczasowego, który znika przed wysłaniem odpowiedzi. Nic nie jest zapisywane na stałe.
- Metadane (na przykład miejsce zrobienia zdjęcia) są usuwane przed odczytem.
- Do dziennika trafia najwyżej nazwa rodzaju błędu, nigdy treść strony. Google zapisuje przy każdym żądaniu do funkcji zwykły wpis (adres IP, godzina, rozmiar).

## Adresy tego serwera

| Żądanie | Odpowiedź |
|---|---|
| `POST /odczyt`, treść to samo zdjęcie (JPEG, PNG, WebP, do 10 MB) | `200` i MusicXML |
| | `400 {"error":"bad-image"}`: to nie jest zdjęcie w obsługiwanym formacie |
| | `413 {"error":"too-large"}`: za duży plik |
| | `422 {"error":"no-notes"}`: nie widać nut |
| | `500 {"error":"failed"}`: odczyt się nie udał |
| `GET /zdrowie` | `200 {"ok":true}` |

MusicXML zawiera dźwięki **zapisane** na kartce. Serwer nie wie, na jaki instrument są nuty, więc przeliczenie na dźwięki brzmiące (ADR 0007) należy do aplikacji. Odczyt bywa błędny, dlatego aplikacja musi pokazać wynik do sprawdzenia przed zapisaniem.

## Praca lokalna (Python 3.12)

```sh
python3.12 -m venv .venv && .venv/bin/pip install -r requirements-dev.txt
.venv/bin/pytest tests/test_app.py   # szybkie, bez modeli
.venv/bin/pytest                     # także prawdziwy odczyt; pierwszy raz pobiera ok. 175 MB modeli
.venv/bin/gunicorn --timeout 55 wsgi:app
curl --data-binary @tests/fixtures/wlazl-kotek.jpg localhost:8000/odczyt
```

Wersje w `requirements.in` zmienia się ręcznie; `requirements.txt` to pełna lista z `pip freeze`.

## Uruchomienie

Przed udostępnieniem uczniom potrzebna jest odpowiedź prawnika w sprawie zdjęć od dzieci ([O1](../../context/discovery/tests/O1-questions-for-the-lawyer.md)).

1. Raz, właściciel projektu z planem Blaze, w [Cloud Shell](https://shell.cloud.google.com/?project=grajek-app): `scripts/setup-backend-deploy.sh`. Skrypt włącza usługi, tworzy bazę, Storage (zdjęcia w `nuty/`, których funkcja nie skasowała, Google usuwa, gdy mają ponad dobę), brakujące sekrety oraz konto `grajek-deploy` z uprawnieniami do wdrażania. Niczego nie wdraża. Na końcu podaje numer projektu.
2. Każde wdrożenie: GitHub, Actions, **Deploy backend**, z gałęzi `main` i z tym numerem. Wdraża ten serwer jako prywatny, pozwala go wywoływać tylko kontu funkcji, a potem wgrywa funkcje oraz reguły Firestore i Storage.

Konto `grajek-deploy` nie ma klucza: Google wpuszcza tylko ten jeden plik workflow z gałęzi `main` tego repozytorium. Warto ustawić alert budżetowy.

Zmierzone na 4 procesorach: 5–10 s na stronę, do 1,6 GB pamięci; na 2 procesorach 9–12 s.

## Licencje

Odczyt wykonuje [homr](https://github.com/liebharc/homr) 1.0.0, używany bez zmian jako osobna biblioteka.

- Uses homr (https://github.com/liebharc/homr), licensed under AGPL-3.0, with the additional permission in its `LICENSE_EXCEPTION.md`.
- homr model weights by the homr contributors, https://github.com/liebharc/homr, licensed under CC BY-SA 4.0.

Te dwa wpisy pokazuje aplikacja (`src/utwory/copy.ts`). Kodu homr nie kopiujemy do repozytorium; zmieniona wersja musiałaby być publicznie dostępna.
