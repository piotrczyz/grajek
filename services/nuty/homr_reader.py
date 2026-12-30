"""The reader used in production: homr (https://github.com/liebharc/homr).

homr is called, never copied or changed here; see "Licences" in README.md.
"""

from __future__ import annotations

import contextlib
import io
import os
import tempfile
import threading
import xml.etree.ElementTree as ET

from homr.main import (
    NoStaffDetectedError,
    ProcessingConfig,
    download_weights,
    process_image,
)
from homr.music_xml_generator import XmlGeneratorArguments
from PIL import Image

from app import NoNotesError

CONFIG = ProcessingConfig(
    enable_debug=False,
    enable_cache=False,
    write_staff_positions=False,
    read_staff_positions=False,
    selected_staff=-1,
    transformer_use_gpu=False,
    segnet_use_gpu=False,
    coreml_encoder=False,
    # The player names the piece; skipping the title also skips reading any text.
    title_detection=False,
)

# Redirecting stderr is process-wide, so one page is read at a time.
_one_at_a_time = threading.Lock()


def init() -> None:
    """Download the models (about 175 MB) unless they are already on disk."""
    download_weights(segnet_use_gpu=False, transformer_use_gpu=False, coreml_encoder=False)


def read_with_homr(image: Image.Image) -> bytes:
    with _one_at_a_time, tempfile.TemporaryDirectory(prefix="nuty-") as folder:
        path = os.path.join(folder, "page.png")
        image.save(path, compress_level=1)
        # homr prints what it reads to stderr; keep it out of the server logs.
        with contextlib.redirect_stderr(io.StringIO()):
            try:
                result = process_image(path, CONFIG, XmlGeneratorArguments(False, None, None))
            except NoStaffDetectedError as error:
                raise NoNotesError from error
        with open(result, "rb") as file:
            xml = file.read()
    if ET.fromstring(xml).find(".//note/pitch") is None:  # noqa: S314 (homr's own output)
        raise NoNotesError
    return xml


if __name__ == "__main__":
    init()
