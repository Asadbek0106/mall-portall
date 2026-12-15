# syntax=docker/dockerfile:1
# Stages: "dev" for docker compose, "prod" for Railway. The LAST stage is the default build target.
FROM python:3.13-slim AS base
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1
WORKDIR /app
COPY requirements.txt .
RUN pip install -r requirements.txt
COPY . .
RUN useradd --create-home appuser && chown -R appuser /app
USER appuser

FROM base AS dev
EXPOSE 8000
CMD ["python", "manage.py", "runserver", "0.0.0.0:8000"]

FROM base AS prod
# collectstatic needs a SECRET_KEY only to start Django; this value is not used at runtime.
RUN SECRET_KEY=build-time-only python manage.py collectstatic --noinput
# The host sets PORT; fall back to 8000 for local runs.
CMD ["sh", "-c", "gunicorn config.wsgi:application --bind 0.0.0.0:${PORT:-8000} --workers 2"]
