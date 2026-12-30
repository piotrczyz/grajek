"""HTTP service that reads a photo of printed sheet music into MusicXML.

One endpoint: `POST /odczyt`, body = the photo itself (JPEG, PNG or
WebP). The photo is never stored or logged: it lives in memory and in one
temporary directory that is removed before the response is sent.
"""

from __future__ import annotations

import logging
from collections.abc import Callable
from io import BytesIO

from flask import Flask, Response, jsonify, request
from PIL import Image, ImageOps

MAX_BYTES = 10 * 1024 * 1024
MAX_PIXELS = 40_000_000
# homr scales every page down itself; a longer side than this only costs time.
MAX_SIDE = 3000
MIN_SIDE = 200
FORMATS = ("JPEG", "PNG", "WEBP")

log = logging.getLogger("nuty")

# A reader takes a clean RGB image and returns MusicXML.
Reader = Callable[[Image.Image], bytes]


class NoNotesError(Exception):
    """The photo shows no staff."""


class BadImageError(Exception):
    """The body is not a photo we accept."""


def clean_image(data: bytes) -> Image.Image:
    """Decode the photo, turn it upright and drop its metadata (EXIF holds GPS)."""
    try:
        with Image.open(BytesIO(data), formats=FORMATS) as image:
            # The size comes from the header, before any pixel is decoded.
            if image.width * image.height > MAX_PIXELS:
                raise BadImageError("too many pixels")
            upright = ImageOps.exif_transpose(image)
            if "A" in upright.getbands() or "transparency" in upright.info:
                # Transparent paper would turn black in a plain RGB conversion.
                upright = upright.convert("RGBA")
                paper = Image.new("RGBA", upright.size, "white")
                upright = Image.alpha_composite(paper, upright)
            rgb = upright.convert("RGB")
    except BadImageError:
        raise
    except Exception as error:  # Pillow raises many types on broken files
        raise BadImageError("not a readable image") from error
    if min(rgb.size) < MIN_SIDE:
        raise BadImageError("too small")
    rgb.thumbnail((MAX_SIDE, MAX_SIDE))
    # A new image carries pixels only.
    clean = Image.new("RGB", rgb.size)
    clean.paste(rgb)
    return clean


def create_app(reader: Reader) -> Flask:
    app = Flask(__name__)
    app.config["MAX_CONTENT_LENGTH"] = MAX_BYTES

    def error(status: int, code: str) -> tuple[Response, int]:
        return jsonify(error=code), status

    @app.after_request
    def no_store(response: Response) -> Response:
        response.headers["Cache-Control"] = "no-store"
        response.headers["X-Content-Type-Options"] = "nosniff"
        return response

    @app.errorhandler(413)
    def too_large(_: Exception) -> tuple[Response, int]:
        return error(413, "too-large")

    @app.get("/zdrowie")
    def health() -> Response:
        return jsonify(ok=True)

    @app.post("/odczyt")
    def read() -> Response | tuple[Response, int]:
        try:
            image = clean_image(request.get_data(cache=False))
        except BadImageError:
            return error(400, "bad-image")
        try:
            xml = reader(image)
        except NoNotesError:
            return error(422, "no-notes")
        except Exception as failure:
            # The type only: a message or traceback could quote the page.
            log.error("reading failed: %s", type(failure).__name__)
            return error(500, "failed")
        return Response(xml, mimetype="application/vnd.recordare.musicxml+xml")

    return app
