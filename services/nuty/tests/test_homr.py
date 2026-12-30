"""Reads one generated page with the real models (downloads about 175 MB once)."""

import glob
import os
import tempfile
import xml.etree.ElementTree as ET
from io import BytesIO
from pathlib import Path

import pytest
from PIL import Image

pytest.importorskip("homr")

import homr_reader
from app import create_app

FIXTURE = Path(__file__).parent / "fixtures" / "wlazl-kotek.jpg"
# "Wlazł kotek na płotek", 3/4: pitch and length in quarters.
EXPECTED = (
    "G4:1 E4:1 E4:1 F4:1 D4:1 D4:1 C4:0.5 E4:0.5 G4:2 "
    "G4:1 E4:1 E4:1 F4:1 D4:1 D4:1 C4:0.5 E4:0.5 C4:2"
).split()


@pytest.fixture(scope="module")
def client():
    homr_reader.init()
    return create_app(homr_reader.read_with_homr).test_client()


def notes(xml: bytes) -> list[str]:
    root = ET.fromstring(xml)
    divisions = int(root.findtext(".//divisions"))
    return [
        f"{n.findtext('pitch/step')}{n.findtext('pitch/octave')}:"
        f"{int(n.findtext('duration')) / divisions:g}"
        for n in root.iter("note")
        if n.find("pitch") is not None
    ]


def test_reads_the_page_and_leaves_nothing_behind(client, capfd):
    response = client.post("/odczyt", data=FIXTURE.read_bytes())
    assert response.status_code == 200
    assert notes(response.data) == EXPECTED
    assert glob.glob(os.path.join(tempfile.gettempdir(), "nuty-*")) == []
    assert "note_" not in capfd.readouterr().err


def test_a_page_without_notes(client):
    out = BytesIO()
    Image.new("RGB", (800, 1000), "white").save(out, "PNG")
    response = client.post("/odczyt", data=out.getvalue())
    assert (response.status_code, response.json) == (422, {"error": "no-notes"})
