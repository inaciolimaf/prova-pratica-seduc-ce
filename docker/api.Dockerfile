# API (FastAPI). The dependency layer is invalidated only when the lock changes.
FROM python:3.12-slim

ENV PYTHONUNBUFFERED=1 \
    PYTHONDONTWRITEBYTECODE=1 \
    UV_COMPILE_BYTECODE=1 \
    UV_LINK_MODE=copy \
    UV_PROJECT_ENVIRONMENT=/usr/local \
    DATA_PATH=/app/data/themes-and-syllabus.json \
    REFERENCES_PATH=/app/data/references.json \
    CONTENT_CACHE_PATH=/app/var/content-cache

COPY --from=ghcr.io/astral-sh/uv:0.11 /uv /usr/local/bin/uv

WORKDIR /app

# Dependency layer, invalidated only when the lock changes.
COPY pyproject.toml uv.lock ./
RUN uv sync --frozen --no-dev --no-install-project

COPY api/ ./api/
COPY data/ ./data/
COPY migrations/ ./migrations/
COPY alembic.ini ./
COPY docker/entrypoint-api.sh /usr/local/bin/entrypoint-api.sh
RUN uv sync --frozen --no-dev && chmod +x /usr/local/bin/entrypoint-api.sh

# The process runs without privileges. The only place it writes is the generated-content cache: its directory
# belongs to the app user (a named volume copies this ownership when it is created for the first time).
RUN groupadd --gid 10001 app \
    && useradd --uid 10001 --gid app --no-create-home --shell /usr/sbin/nologin app \
    && mkdir -p /app/var/content-cache \
    && chown -R app:app /app/var
USER app

EXPOSE 8000
# MIGRATE_ON_START=true runs `alembic upgrade head` before the server (the entrypoint; see docs/system/auth.md).
ENTRYPOINT ["/usr/local/bin/entrypoint-api.sh"]
# Behind two proxies in production (Coolify's Traefik -> the web Caddy): X-Forwarded-* from the private
# network is trusted, so the app sees the real scheme and client address.
CMD ["uvicorn", "api.core.asgi:app", "--host", "0.0.0.0", "--port", "8000", "--proxy-headers", "--forwarded-allow-ips", "127.0.0.1,10.0.0.0/8,172.16.0.0/12,192.168.0.0/16"]
