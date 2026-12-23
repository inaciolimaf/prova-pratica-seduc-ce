# Operations

How the system starts, what it reads from its environment, how it fails, how it is packaged and checked, and
where it is deployed. The domains themselves are in `catalog.md`, `panel.md` and `frontend.md`. The
deployment steps are in `docs/deploy-coolify.md`. Spec: `specs/01-architecture.md` (sections "Shape" and
"Infra and docs").

## Where it is

| File | Role |
|---|---|
| `api/core/main.py` | The application factory `create_app`, the lifespan, the routers. Nothing is built at import, so tests build their own app with isolated settings. |
| `api/core/asgi.py` | The served instance: `app = create_app()`. Entry point for uvicorn and the Docker image (`api.core.asgi:app`). |
| `api/core/config.py` | `Settings` (pydantic-settings), `settings()` read once |
| `api/core/db.py` | Engine, session factory, `DbSession` (the unit of work), `transaction`, `CONNECTION_LIMITS`; see `auth.md` |
| `api/core/clock.py` | `now()`: the one clock of the application (tests move it) |
| `api/cli.py` | `python -m api.cli create-admin`: the first administrator; see `auth.md` |
| `migrations/`, `alembic.ini` | Alembic: `env.py` (async, reads `DATABASE_URL`), `versions/` (`0001_accounts`) |
| `docker/entrypoint-api.sh` | The api image's entrypoint: `alembic upgrade head` when `MIGRATE_ON_START=true`, then the server |
| `api/infra/cache/` | The generated-content cache: `ContentCache` (JSON files written, flushed and renamed, one generation per key) and `content_key`; see `study.md` |
| `api/infra/llm/` | The model client, the shared `ask_json` (`ask.py`) and the lenient readers of the answers (`json_answer.py`); see `panel.md` and `study.md` |
| `api/infra/llm/json_answer.py` | `find_json` and the tolerant field types of the model's answers (shared by the panel, the study module and the coach) |
| `api/core/health.py` | `GET /health` |
| `api/core/errors.py` | `AppError` and the problem+json handlers |
| `api/core/schema.py` | `CamelModel` (camelCase on the wire) and `Trimmed` |
| `api/core/log.py` | structlog configuration: JSON in production, console otherwise |
| `api/core/__init__.py` | Package marker |
| `tools/function_size.py` | Lint: at most 30 useful lines per function, 300 per file |
| `tools/docs_coverage.py` | `make docs`: documentation covers the modules and cites only paths that exist |
| `tools/openapi.py` | `make openapi`: writes `openapi.json` from the application |
| `tools/__init__.py` | Package marker of the tools |
| `docker/api.Dockerfile` | Image of the API |
| `docker/web.Dockerfile` | Image of the frontend: a Vite build served by Caddy |
| `docker/Caddyfile` | Caddy: static files, `/api/*` and `/health` proxied to `api:8000` |
| `docker-compose.yml` | Local stack: db (Postgres 17, host port 5438), api on 8771 (migrated on start), web on 8772 |
| `docker-compose-coolify.yml` | Production stack for Coolify (see its header for what differs) |
| `.dockerignore`, `.gitignore` | What stays out of the images and out of git |
| `.env.example` | The variables, commented by section. Copy to `.env` (not versioned). |
| `Makefile` | Every command of the project (`make` with no target lists them) |
| `pyproject.toml` | Python project, ruff, mypy, import-linter, pytest, coverage and the `[tool.docs-coverage]` config |
| `uv.lock`, `.python-version` | Python dependencies (locked) and the Python version (3.12) |
| `web/package.json`, `web/package-lock.json` | Frontend dependencies (locked) and scripts |
| `.github/workflows/ci.yml` | The CI |
| `docs/deploy-coolify.md` | The deploy steps and the list of variables the server must have |

## Settings

Read once by `settings()` (`api/core/config.py`). The field names are the lower-case names; environment
variables are matched case-insensitively. A `.env` file in the working directory is read too.

| Variable | Default | Required | Meaning |
|---|---|---|---|
| `ENVIRONMENT` | `development` | no | `development`, `production` or `test`. Production turns on the JSON log and the key checks. |
| `OPENROUTER_API_KEY` | none | in production | Key of OpenRouter. Without it the panel answers 503 (development). |
| `LLM_MODEL` | `deepseek/deepseek-v4-flash` | no | The model of the panel |
| `LLM_PROVIDER` | `deepinfra` | no | Preferred OpenRouter provider; empty lets OpenRouter choose |
| `DATA_PATH` | `data/themes-and-syllabus.json` | no | The subjects file; a relative path starts at the repository root |
| `REFERENCES_PATH` | `data/references.json` | no | The curated references the generated study material cites (same rule) |
| `CONTENT_CACHE_PATH` | `var/content-cache` | no | Where the generated study guides and model lessons are kept, one JSON file each (same rule; git-ignored) |
| `DATABASE_URL` | `postgresql+asyncpg://ensaio:ensaio@localhost:5438/ensaio` | no (in production: required) | Postgres 17 through asyncpg. Production refuses the local default; see `auth.md` |
| `SESSION_COOKIE_SECURE` | unset: `true` in production, `false` elsewhere | no | The `Secure` attribute of the session cookie |

**No secret has a default value.** With `ENVIRONMENT=production` the process refuses to start (before any
port opens) when the key is missing, shorter than 32 characters, or equal to the placeholder of
`.env.example` (`sk-or-v1-replace-with-your-own-key-0000000000`). It also refuses a `DATABASE_URL` equal to the
local compose default (`Settings._production_database`). The checks are in
`Settings._production_key`. They are tested in `tests/unit/test_settings.py` (`test_production_refuses_missing_key`,
`test_production_refuses_short_key`, `test_production_refuses_the_example_placeholder`, `test_production_accepts_a_real_key`).

Variables outside the application, read by the tooling and the containers:

| Variable | Read by | Default | Meaning |
|---|---|---|---|
| `API_PORT` | `Makefile` (`dev-api`), `docker-compose.yml` | `8771` | Port of the API on the host |
| `WEB_PORT` | `Makefile` (`dev-web`), `docker-compose.yml` | `8772` | Port of the web app on the host |
| `E2E_PORT` | `Makefile` (`e2e`) | `8773` | Port of the API started for the browser tests |
| `API_URL` | `Makefile`, `web/vite.config.ts` | `http://localhost:$(API_PORT)` | Where Vite proxies `/api` and `/health` |
| `DB_PORT` | `Makefile`, `docker-compose.yml` | `5438` | Host port of the local Postgres (5434–5437 belong to other projects on this machine) |
| `TEST_DATABASE_URL` | `tests/integration/conftest.py`, `Makefile` (`test-back`), CI | `postgresql+asyncpg://ensaio:ensaio@localhost:5438/ensaio_test` | The test database. Without it, or when it does not answer, the database tests **skip** with a reason |
| `PLAYWRIGHT_WORKERS` | `web/playwright.config.ts` | `3` | Browser workers |
| `TZ` | compose files | `America/Fortaleza` | Time zone of the containers |
| `SERVICE_FQDN_WEB_80` | Coolify (not typed by hand) | none | The domain of `web`, written by Coolify |

Compose reads `.env` for `${VAR:-default}` substitution, so the ports can be changed in `.env` without
editing the files.

## API core

- **Application** (`api/core/main.py`): `create_app` builds the FastAPI app with the title "Ensaio da
  Prova Prática", the docs at `/api/docs` and the OpenAPI at `/api/openapi.json` (no ReDoc). It loads the
  catalog into `app.state.subjects`, builds the model client into `app.state.llm` (`None` without a key),
  registers the error handlers, and mounts the routers in two lists: `PUBLIC_ROUTERS` (health, sign-in) and
  `PROTECTED_ROUTERS` (catalog, panel, study, coach), each protected router behind `require_session`; the account
  and admin routers of `auth` carry their own dependencies. A new router goes into `PROTECTED_ROUTERS`, or the
  protection test fails. The docs routes exist outside production only (`dev_docs`). See `auth.md`.
- **Lifespan:** configures the log with the environment, logs `api.starting` (with whether the model is
  configured), closes the database pool on shutdown (`api.core.db.close`) and logs `api.stopped`. The application
  does not connect to the database at start: the engine connects on the first request.
- **Health:** `GET /health` answers `{ "status": "ok" }` with no dependency. The containers and the proxy
  use it.
- **Errors** (`api/core/errors.py`): every error is `application/problem+json` (RFC 9457) with `type`,
  `title`, `status`, `detail` (product text in Portuguese) and `instance` (the path). Handlers:
  - `AppError` (domain errors, see `panel.md`): its own status, title, detail and `type`. An empty detail is
    refused when the error is built;
  - HTTP errors (`StarletteHTTPException`, for example an unknown route): the status, with the text as
    `title` and `detail` and `type` `about:blank`;
  - validation (`RequestValidationError`): 422 with `type` `validation`, title "Requisição inválida",
    `detail` "Campos inválidos: <fields>." and the list `errors` (`loc`, `msg`, `type`).
- **Logs** (`api/core/log.py`): structlog at INFO. In production each line is JSON (the Coolify logs);
  elsewhere it is the console renderer. Modules log with `log(__name__)`; the log events are named
  `<area>.<event>` (for example `llm.stream_failed`, `panel.review_interrupted`).
- **Schemas** (`api/core/schema.py`): `CamelModel` turns snake_case fields into camelCase on the wire.
  `Trimmed` strips the spaces of the text the candidate typed.

## Packaging

### API image (`docker/api.Dockerfile`)

`python:3.12-slim`, with `uv` copied from its official image. The dependencies are installed in a layer
of their own (`uv sync --frozen --no-dev --no-install-project`, from `pyproject.toml` and `uv.lock`), so a
code change does not reinstall them. The image copies `api/` and `data/`, sets `DATA_PATH` to the copy of the
subjects file, exposes 8000 and starts uvicorn with `--proxy-headers` and the private networks as
trusted forwarders (the Coolify proxy and the web container).

### Web image (`docker/web.Dockerfile`)

Two stages: `node:24-alpine` runs `npm ci` and `npm run build` (typecheck and `vite build`); `caddy:2-alpine`
serves the built SPA (web/dist, created by the build) from `/srv`. `docker/Caddyfile`:

- `/api/*` and `/health` → `reverse_proxy api:8000`;
- every other path → the file if it exists, else `index.html` (the single page app);
- gzip; `trusted_proxies static private_ranges` (the forwarded address of a proxy on the Docker network is
  kept, a public client's header is replaced).

### `.dockerignore`

Keeps `.git`, `.venv`, `legacy`, `docs`, `specs`, `tests`, `tools`, the caches, `.env*`, `openapi.json`,
web/node_modules, web/dist and the frontend's build and test outputs out of the build context.

## Compose

`docker-compose.yml` (local):

- `db`: `postgres:17-alpine`, user, password and database `ensaio` (local values; the file is versioned), port
  `${DB_PORT:-5438}` → 5432, volume `db-data`, `pg_isready` healthcheck every 2 s.
- `api`: built from `docker/api.Dockerfile`, starts after `db` is healthy, `DATABASE_URL` pointing at `db`,
  `MIGRATE_ON_START=true`, port `${API_PORT:-8771}` → 8000, healthcheck on `/health`
  (10 s interval, 10 retries, 20 s start period), `restart: unless-stopped`. Its environment comes from the
  `x-api-env` block: `ENVIRONMENT` (default development), `OPENROUTER_API_KEY` (default empty), `LLM_MODEL`,
  `LLM_PROVIDER`, `TZ`.
- `api` also mounts the named volume `api-cache` at `/app/var/content-cache` (the generated study material).
- `web`: built from `docker/web.Dockerfile`, port `${WEB_PORT:-8772}` → 80, starts after `api` is healthy
  (`depends_on: condition: service_healthy`), healthcheck with `wget` on `/`.
- A fixed subnet `10.89.40.0/24` for the default network: other projects on this machine already use the
  Docker default pools.

`docker-compose-coolify.yml` (production), by its own header:

1. `expose` instead of `ports`: nothing is published on the host; only Coolify's proxy reaches the services.
2. Only `web` gets a domain. Its Caddy serves `/api` and `/health` from `api:8000`, so one origin.
3. `OPENROUTER_API_KEY` is required with `${OPENROUTER_API_KEY:?...}`: a deploy without it fails.
4. `ENVIRONMENT` is fixed to `production`.
5. `restart: unless-stopped` on both services.
6. `start_period` on the healthchecks (40 s for `api`, 15 s for `web`).
7. `web` starts only when `api` is healthy; `api` starts only when `db` is healthy.
0. A `db` service (Postgres 17, named volume `db-data`) whose password is Coolify's magic variable
   `${SERVICE_PASSWORD_POSTGRES}`; `api` builds its `DATABASE_URL` from the same variable and runs the migrations on
   start. The first deploy needs no variable typed by hand.
8. The same `api-cache` volume, kept across deploys.

Local `make up` / `make down` / `make logs` use the local file.

## Makefile

`make` with no target lists the commands. Groups:

| Target | What it does |
|---|---|
| `install` | `install-back` (`uv sync --frozen`) and `install-web` (`npm ci` in `web/`) |
| `e2e-browsers` | Installs the Chromium of Playwright, once per machine |
| `dev-api` | API with reload on `API_PORT` (8771); docs at `/api/docs` |
| `dev-web` | Vite on `WEB_PORT` (8772), `--strictPort`, proxying `/api` and `/health` to `API_URL` |
| `lint` | `lint-back` (ruff check, ruff format check, `tools.function_size`, `lint-imports`) and `lint-web` (eslint on `src tests e2e`, prettier check) |
| `types` | `types-back` (strict mypy on `api`, `tests`, `tools`) and `types-web` (`tsc --noEmit`) |
| `openapi` | Writes `openapi.json` from the application |
| `web-types` | `openapi`, then regenerates `web/src/api/types.ts` |
| `types-check` | Fails when `types.ts` is out of date with the backend |
| `docs` | `tools.docs_coverage` (see below) |
| `db`, `db-test` | `docker compose up -d --wait db` (host port 5438); `db-test` creates the database `ensaio_test` (idempotent) |
| `migrate`, `admin` | `alembic upgrade head`; `admin EMAIL=… NAME=…` runs `python -m api.cli create-admin` (the password is typed twice) |
| `test` | `test-back` (`pytest --cov`, 180 s timeout; needs `make db` and `make db-test`) and `test-web` (`vitest run --coverage`, 180 s timeout) |
| `e2e` | Starts the API on `E2E_PORT` (8773), waits up to 60 s for `/health`, runs Playwright against the build; stops the API on exit |
| `build` | Typecheck and `vite build` of the frontend |
| `up`, `down`, `logs` | Local compose: build and start (waits for the healthchecks), stop, follow the logs |
| `check` | Everything CI runs, in one command: `lint types types-check docs test build e2e` |

`make help` prints the list from the `## ` comments in the Makefile.

## Quality configuration

- **ruff** (`pyproject.toml`): line length 110, Python 3.12, rule families `E F W I N UP B A C4 SIM RUF ANN S ASYNC PLR0913`
  (ANN401, RUF001–003, RUF012, S101 and S311 ignored), `max-args` 7. Tests are exempt from `S`, `ANN`,
  `PLR0913` and `E501`.
- **Function size** (`tools/function_size.py`, `[tool.function-size]`): 30 useful lines per function, 300 per
  file, in `api`, `tests` and `tools`.
- **Import boundaries** (import-linter, `[[tool.importlinter.contracts]]`): the layers `api.modules` →
  `api.infra` → `api.core`; the modules `catalog` and `panel` do not import each other; `study`, `coach`, `panel` and
  `auth` are imported only through their `__init__.py` (other code, `api.core.main` and `api.cli`); the coach may import
  the panel's public interface (`LessonContext`, `lesson_context`), the one allowed edge between domain modules.
  `api.core.main` is the composition root and may import every module, `api.infra.llm` and `api.infra.cache`.
- **mypy:** `strict`, `warn_unreachable`, the pydantic plugin, over `api`, `tests` and `tools`.
- **pytest:** `asyncio_mode = "auto"`; a `DeprecationWarning` raised from `api` is an error.
- **Coverage:** source `api`; `fail_under = 99` (the floor, rounded down from the measured total). Run with
  `COVERAGE_CORE=sysmon` (the Makefile exports it): the default tracer loses the lines that run inside SQLAlchemy's
  greenlets and reports code as uncovered that the tests run.
- **Docs coverage** (`[tool.docs-coverage]`): `docs = "docs/system"`; `require` lists the backend core files,
  the infra packages and their `llm` files, the API modules, the frontend routes, the frontend screen
  modules and the browser adapters; `roots` lists the folders whose paths the docs may cite.
- **Frontend:** `web/tsconfig.json` (strict, no unused locals or parameters), `web/eslint.config.js` (see
  `frontend.md`, "Rules and guarantees"), `web/.prettierrc.json` (width 110), `web/vite.config.ts` (Vitest
  with 60% coverage floors).

## Documentation guarantee: `make docs`

`tools/docs_coverage.py` runs in `make docs`, in `make check` and in the CI job `check`:

- **DOC001 (undocumented):** every path matched by `require` is cited between backticks in some file of
  `docs/system/` (a folder counts if it or a file inside it is cited).
- **DOC002 (dead path):** every repository path cited between backticks in `docs/system/` exists (paths of
  the folders in `roots`; git-ignored files are accepted, for example a local build), and every
  `tests/<file>.py::<name>` points to a real `def name` in that file.

Globs, `<placeholders>`, `...` and snippets with spaces are not paths and are not checked.

## CI (`.github/workflows/ci.yml`)

Runs on pushes to `main` and on pull requests. Node 24, `uv` through `astral-sh/setup-uv`. Five jobs run
side by side, each with a six-minute timeout (`mutation` twelve):

| Job | Steps |
|---|---|
| `check` | `make install`, `make lint`, `make types`, `make types-check`, `make docs`, `make build` |
| `back` | `make install-back`, `make test-back`; a Postgres 17 service (tmpfs, healthcheck every 2 s), `TEST_DATABASE_URL` set to it |
| `mutation` | `make install-back`, `make mutation MUTATION_BASE=…`; the same Postgres service |
| `web` | `make install-web`, `make test-web` |
| `e2e` | `make install`, `make e2e` (Playwright runs the runner image's Google Chrome, `channel: "chrome"` when `CI` is set, so no browser download). No database: the API it starts answers `/health`, and every browser test mocks `/api` |
| `gate` | Needs the four jobs. Fails when any of them failed or was cancelled, and when the run took more than 180 s (read from the run's start time through the GitHub API). |

The steps are Makefile targets; the workflow has no step that the Makefile does not run.

## Deploy

Deployment is manual and prepared, never run by the repository. The production stack is
`docker-compose-coolify.yml` on Coolify; the step-by-step is `docs/deploy-coolify.md`.

Variables that the server (Coolify's Environment Variables tab) must have: `OPENROUTER_API_KEY` (required, the only
one). `LLM_MODEL` and `LLM_PROVIDER` (optional, the compose defaults apply). `REFERENCES_PATH` and `CONTENT_CACHE_PATH`
keep their defaults (the image's `data/references.json` and the `api-cache` volume). `ENVIRONMENT`, `DATA_PATH`,
`DATABASE_URL` (built from Coolify's generated `SERVICE_PASSWORD_POSTGRES`), `MIGRATE_ON_START` and the ports are
fixed by the compose file and must not be set there. A variable set on the server is never
renamed or removed (the project's operations rule).

The database is Postgres 17 (service `db`, named volume `db-data`, the accounts; see `auth.md`). The other volume is
the generated-content cache: `api-cache` (a named volume mounted at `/app/var/content-cache` in both compose files). Losing it only means that the study guides and model lessons
are generated again on the next request. The API image creates that directory owned by the app user (uid
10001), so the process can write there without privileges.

## Points of attention

- **`api.core.asgi` builds the app on import.** `uvicorn api.core.asgi:app` reads the settings and the subjects
  file at start: a bad production key or a broken subjects file stops it before any port opens.

- **Tests need Postgres.** `make test-back` skips the database tests with a reason when `TEST_DATABASE_URL` is not
  set or does not answer: start the database with `make db` and create the test database with `make db-test`.
  `make test-unit` needs no database. CI always has the service, so a skip there would be a failure in disguise:
  the count of skipped tests must be zero.
- **Mutation testing.** `make mutation` mutates the functions changed against `MUTATION_BASE` (default
  `origin/main`; use `MUTATION_BASE=HEAD` locally before the first push) and `make mutation-all` the whole scope
  (the panel's evaluation and questions parsing, `api/infra/llm/json_answer.py`, the drills' answers, the study
  schemas, guide and lesson parsing, the coach's step parsing, the references loader, the topic resolution and
  the cache store), tier minimum 80%. Configured in `[tool.mutmut]` / `[tool.mutation]` of `pyproject.toml`,
  driver in `tools/mutation.py`. The mutated code is covered by the unit tests only (`tests/unit/`, 5 s).
- **Port 8772 in two places.** `make dev-web` passes `--port 8772`; `web/vite.config.ts` defaults to 5173
  when run without the Makefile. Use `make dev-web`.
- **The coverage floors are floors.** `fail_under = 99` (the backend) and the 60% of the frontend are the measured numbers
  rounded down; raise them when the real figure rises.
- **The CI gate measures the whole run,** not each job: a slow `e2e` job can fail `gate` even when every
  job is green.
