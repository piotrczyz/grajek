from io import BytesIO

import pytest
from PIL import Image

import app as service
from app import NoNotesError, create_app

URL = "/odczyt"


def photo(size=(400, 600), fmt="JPEG", mode="RGB", colour="white", **options) -> bytes:
    out = BytesIO()
    Image.new(mode, size, colour).save(out, fmt, **options)
    return out.getvalue()


@pytest.fixture
def seen():
    return []


@pytest.fixture
def client(seen):
    def reader(image):
        seen.append(image)
        return b"<score-partwise/>"

    return create_app(reader).test_client()


def client_raising(error):
    def reader(_):
        raise error

    return create_app(reader).test_client()


@pytest.mark.parametrize("fmt", ["JPEG", "PNG", "WEBP"])
def test_returns_musicxml(client, fmt):
    response = client.post(URL, data=photo(fmt=fmt))
    assert response.status_code == 200
    assert response.data == b"<score-partwise/>"
    assert response.mimetype == "application/vnd.recordare.musicxml+xml"
    assert response.headers["Cache-Control"] == "no-store"


def test_turns_the_photo_upright_and_drops_metadata(client, seen):
    exif = Image.Exif()
    exif[0x0112] = 6  # rotated by 90 degrees
    exif[0x010E] = "private"
    assert client.post(URL, data=photo((400, 600), exif=exif)).status_code == 200
    assert seen[0].size == (600, 400)
    assert not seen[0].getexif()
    assert not seen[0].info


def test_transparent_paper_becomes_white(client, seen):
    client.post(URL, data=photo(fmt="PNG", mode="RGBA", colour=(0, 0, 0, 0)))
    assert seen[0].getpixel((0, 0)) == (255, 255, 255)


def test_scales_a_large_photo_down(client, seen):
    client.post(URL, data=photo((4000, 2000)))
    assert seen[0].size == (3000, 1500)


@pytest.mark.parametrize(
    "body",
    [b"", b"not an image", photo()[:200], photo(fmt="GIF", mode="L"), photo((50, 50))],
    ids=["empty", "text", "truncated", "gif", "tiny"],
)
def test_rejects_what_is_not_a_photo(client, seen, body):
    response = client.post(URL, data=body)
    assert (response.status_code, response.json) == (400, {"error": "bad-image"})
    assert seen == []


def test_rejects_too_many_pixels(client, monkeypatch):
    monkeypatch.setattr(service, "MAX_PIXELS", 1000)
    assert client.post(URL, data=photo()).status_code == 400


def test_rejects_a_body_over_the_limit(client):
    response = client.post(URL, data=b"x" * (service.MAX_BYTES + 1))
    assert (response.status_code, response.json) == (413, {"error": "too-large"})


def test_says_when_there_are_no_notes():
    response = client_raising(NoNotesError()).post(URL, data=photo())
    assert (response.status_code, response.json) == (422, {"error": "no-notes"})


def test_a_failure_leaks_nothing(caplog):
    response = client_raising(ValueError("secret page content")).post(URL, data=photo())
    assert (response.status_code, response.json) == (500, {"error": "failed"})
    assert "ValueError" in caplog.text
    assert "secret" not in caplog.text


def test_health(client):
    assert client.get("/zdrowie").json == {"ok": True}
