# Prova Prática (SEDUC-CE rehearsal) — main commands. `make` with no target lists the commands.

# The database of the compose stack (host port 5438; other projects on this machine use 5434-5437) and the one the
# tests use. CI sets TEST_DATABASE_URL to its own Postgres service.
DB_PORT ?= 5438
TEST_DATABASE_URL ?= postgresql+asyncpg://ensaio:ensaio@localhost:$(DB_PORT)/ensaio_test
# The coverage tracer of Python 3.12: the default one loses the lines run inside SQLAlchemy's greenlets.
export COVERAGE_CORE := sysmon
API_PORT ?= 8771
WEB_PORT ?= 8772
# The API started by `make e2e`: its own port, so it does not clash with `make dev-api` on API_PORT.
E2E_PORT ?= 8773
API_URL ?= http://localhost:$(API_PORT)

.DEFAULT_GOAL := help
.PHONY: help install install-back install-web e2e-browsers audit-shots db db-test migrate admin dev-api dev-web \
	lint lint-back lint-web types types-back types-web openapi web-types types-check \
	test test-back test-unit test-web e2e golden-update mutation mutation-all docs build check up down logs

help: ## List the available commands
	@grep -E '^[a-zA-Z_-]+:.*?## ' $(MAKEFILE_LIST) | \
		awk 'BEGIN {FS = ":.*?## "}; {printf "  \033[36m%-14s\033[0m %s\n", $$1, $$2}'

# --- Setup ------------------------------------------------------------------

install: install-back install-web ## Install backend (uv) and frontend (npm) dependencies

install-back: ## Backend dependencies from uv.lock
	uv sync --frozen

install-web: ## Frontend dependencies from web/package-lock.json
	cd web && npm ci --no-audit --no-fund

e2e-browsers: ## Install the Chromium that Playwright uses (once per machine)
	cd web && npx playwright install --with-deps chromium

# --- Development ------------------------------------------------------------

# --- Database and accounts --------------------------------------------------

db: ## Start the local Postgres (compose service db, host port 5438) and wait until it answers
	docker compose up -d --wait db

db-test: db ## Create the test database ensaio_test on the compose Postgres (idempotent)
	docker compose exec -T db psql -U ensaio -d ensaio -tAc "SELECT 1 FROM pg_database WHERE datname = 'ensaio_test'" | grep -q 1 || \
		docker compose exec -T db psql -U ensaio -d ensaio -c "CREATE DATABASE ensaio_test OWNER ensaio"

migrate: ## Apply the migrations to DATABASE_URL (alembic upgrade head); the api image does it on start too
	uv run alembic upgrade head

admin: ## Create an administrator: make admin EMAIL=dona@example.com NAME="Dona" (the password is typed twice)
	uv run python -m api.cli create-admin --email "$(EMAIL)" --name "$(NAME)"

dev-api: ## API with reload on port 8771 (API_PORT); docs at /api/docs
	uv run uvicorn api.core.asgi:app --reload --port $(API_PORT)

dev-web: ## Vite dev server on port 8772 (WEB_PORT), proxying /api and /health to API_URL
	cd web && API_URL=$(API_URL) npm run dev -- --port $(WEB_PORT) --strictPort

# --- Quality ----------------------------------------------------------------

lint: lint-back lint-web ## Every linter: backend and frontend

lint-back: ## ruff check + format check, 30-line function cap, module boundaries (import-linter)
	uv run ruff check .
	uv run ruff format --check .
	uv run python -m tools.function_size
	uv run lint-imports

lint-web: ## eslint + prettier check on the frontend
	cd web && npm run lint && npm run format:check

types: types-back types-web ## Strict type checks: mypy and tsc

types-back: ## Strict mypy on api, tests and tools
	uv run mypy

types-web: ## tsc --noEmit on the frontend
	cd web && npm run typecheck

openapi: ## Write openapi.json from the backend (input of the frontend types)
	uv run python -m tools.openapi

web-types: openapi ## Regenerate web/src/api/types.ts from openapi.json
	cd web && npm run types

types-check: ## Fail when web/src/api/types.ts is out of date with the backend
	@before=$$(sha256sum web/src/api/types.ts 2>/dev/null || echo none); \
	$(MAKE) --no-print-directory web-types; \
	after=$$(sha256sum web/src/api/types.ts); \
	if [ "$$before" != "$$after" ]; then \
		echo "web/src/api/types.ts was out of date: run make web-types and commit the result"; exit 1; \
	fi

docs: ## Check that docs/system/ cites every module and that nothing cited is gone
	uv run python -m tools.docs_coverage

# --- Tests ------------------------------------------------------------------

test: test-back test-web ## Backend and frontend test suites with coverage floors

test-back: ## pytest with coverage (floor: fail_under in pyproject.toml); needs the test database (make db, make db-test)
	TEST_DATABASE_URL=$(TEST_DATABASE_URL) timeout 180 uv run pytest -q --cov

test-unit: ## Backend unit tests only, no database, no in-process app (about a second): fast feedback while coding
	timeout 180 uv run pytest -q -m "not integration"

golden-update: ## Rewrite the golden prompt snapshots from the builders: read the diff before committing
	uv run python -m tests.golden.update

# --- Mutation testing (skill mutation-testing) ------------------------------------------------

#: What `make mutation` diffs against. This repository has no remote yet: `make mutation MUTATION_BASE=HEAD`.
MUTATION_BASE ?= origin/main

mutation: ## Mutation testing on the functions changed since MUTATION_BASE; fails below a tier minimum or past 5 s of tests
	timeout 600 uv run python -m tools.mutation --base $(MUTATION_BASE)

mutation-all: ## Mutation testing on every file of [tool.mutation].paths; survivors in mutants-survivors.md (40 min max)
	timeout 2400 uv run python -m tools.mutation --all --survivors mutants-survivors.md

test-web: ## Vitest with coverage (floors: web/vite.config.ts)
	cd web && timeout 180 npm test -- --coverage

audit-shots: ## Screenshots of every screen (390/768/1280 px, light and dark) into web/audit-shots/, for the frontend audit
	cd web && npx playwright test --project=audit

# The API started here needs no database: it connects on the first request, and every browser test mocks /api.
e2e: install-back ## Playwright against the build; starts the API on port 8773 and waits for /health
	mkdir -p web/test-results
	@set -e; \
	.venv/bin/uvicorn api.core.asgi:app --port $(E2E_PORT) > web/test-results/api.log 2>&1 & \
	pid=$$!; \
	trap 'kill $$pid 2>/dev/null || true' EXIT; \
	ok=""; \
	for i in $$(seq 1 60); do \
		if curl -sf http://localhost:$(E2E_PORT)/health >/dev/null; then ok=1; break; fi; \
		sleep 1; \
	done; \
	if [ -z "$$ok" ]; then cat web/test-results/api.log; echo "API did not answer /health in 60 s"; exit 1; fi; \
	cd web && API_URL=http://localhost:$(E2E_PORT) timeout 300 npm run e2e

# --- Build and containers ---------------------------------------------------

build: ## Production build of the frontend (typecheck + vite build)
	cd web && npm run build

up: ## Build and start db, api (migrated on start) and web with docker compose (web on port 8772)
	docker compose up -d --build --wait

down: ## Stop the compose containers
	docker compose down

logs: ## Follow the logs of every service
	docker compose logs -f

# --- Everything CI runs -----------------------------------------------------

check: lint types types-check docs test build e2e ## Everything CI runs, in one command (test needs make db)
