FROM python:3.12-slim

ENV PYTHONUNBUFFERED=1 PYTHONDONTWRITEBYTECODE=1
WORKDIR /srv

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY app.py homr_reader.py wsgi.py ./
# The models are part of the image, so a cold start downloads nothing.
RUN python homr_reader.py

RUN useradd --system --no-create-home nuty
USER nuty

# One worker, one page at a time. A page stuck for 55 s is cut off.
CMD exec gunicorn --bind "0.0.0.0:${PORT:-8080}" --workers 1 --timeout 55 wsgi:app
