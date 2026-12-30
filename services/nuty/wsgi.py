"""Entry point for gunicorn: `gunicorn wsgi:app`."""

import homr_reader
from app import create_app

homr_reader.init()
app = create_app(homr_reader.read_with_homr)
