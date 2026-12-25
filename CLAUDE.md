# CLAUDE.md — Ensaio da Prova Prática (SEDUC-CE)

A rehearsal tool for the practical lesson of the SEDUC-CE 2026 teacher exam: 20 minutes of lesson in front
of a panel, then 5 minutes of questions. The candidate drafts a plan, gives the lesson with a hidden clock
and dictation, and an AI panel (the CEV/UECE 2018 rubric) grades it. Main principle: **the panel grades on
the server** (the score and the elimination are computed in `api/modules/panel/evaluation/`, not taken from
the model), and **the candidate's data stays in the browser**. Since spec 03, **only signed-in people use the app**:
the accounts are in Postgres (`api/modules/auth/`), an administrator creates them, and every `/api` route except the
sign-in needs a session (`docs/system/auth.md`).

This project follows the **`project-standard`** skill (`~/.claude/skills/project-standard/`), with the
`frontend-standard`, `test-speed` and `mutation-testing` skills. Source of all of them:
https://github.com/inaciolimaf/project-standard. A change to the standard (lint, tests, docker, CI,
documentation) applies in both places: here and in the skill.

## Documentation — read first, update together

- **`docs/system/`** explains the system as it is: one file per domain (`catalog.md`, `panel.md`,
  `frontend.md`, `operations.md`), index in `docs/system/README.md`. Before touching a domain, read its file.
- **Every change to the system updates the documentation in the same commit**: route, table, flow, rule,
  environment variable, Makefile target, new, removed or renamed file → the domain's file. New domain → new
  file + a line in the index.
- **Keep the `.md` files tidy**: when passing through a documentation file (this `CLAUDE.md`, `README.md`,
  `docs/system/`, the specs), fix what is outdated, duplicated or confusing, even if it is not part of the task.
- **This `CLAUDE.md` updates too**: a new command, a new convention, a discovered pitfall, a structure change.
- `specs/` is what was asked and why; divergence from the code is recorded in `docs/system/` ("Points of attention").
- Guarantee: `make docs` (in `make check` and in the CI job `check`). It fails on an undocumented module or
  route, and on a cited path that does not exist.

## Language

- **The code is all in English**: identifiers, file and folder names, API routes and fields, error types,
  comments, docstrings, documentation (`docs/`, specs, this file, README) and commit messages.
- **Only what a person reads in the product is in pt-BR**: the screens, the error `detail` and `title`, the
  prompts to the model (they are product text), the screen URLs (`/temas`, `/simulado`, `/historico`), and the
  2018 statistics labels.
- **Every domain name comes from `docs/glossary.md`** (product term in pt-BR → name in code). A new term enters
  the glossary in the same commit that introduces it.
- **Never renamed**: environment variables configured on the server (`OPENROUTER_API_KEY`, `LLM_MODEL`,
  `LLM_PROVIDER`, `TZ`, see `docs/deploy-coolify.md`), the Makefile targets, the localStorage key
  `ensaio-seduc-ce` (a value stored in a candidate's browser), past commits.
- **The `série` (school year) field was removed on purpose (2026-12-22)**: the edital names no grade for the
  lesson. Do not bring it back in the screens, the prompts, the `.doc` plan or the tests that check its absence.
  The rule is guaranteed by `web/tests/lib/download.test.ts`, `web/tests/modules/guide.test.tsx` and
  `tests/golden/test_prompt_text.py::test_lesson_context_matches_the_legacy_ctx_without_series_line`.
- **`legacy/` is the old version, frozen.** It is the single-HTML Claude artifact (`legacy/src/template.html`,
  the page, `legacy/server.py`, `legacy/build.py`, `legacy/GUIA.md`). It is kept as the reference of the
  copy: `tests/golden/` checks every prompt literal against `legacy/src/template.html`. Do not edit it. It is
  excluded from ruff, mypy and the Docker images, and no command builds or runs it.

## Where things are

```
api/
  core/           app factory and lifespan (main), settings, errors (problem+json), health, log, schema,
                  db (engine, the unit of work `DbSession`), clock
  cli.py          operator commands: `python -m api.cli create-admin` (the first administrator)
  infra/llm/      the model client: protocol, OpenRouter client, FakeLLM for tests, factory, errors, `ask_json`
                  (`ask.py`, the one way to ask for a JSON answer) and the lenient readers (`json_answer.py`)
  modules/catalog/   subjects and themes (loading/), 2018 statistics (statistics/), routes
  modules/panel/     the AI panel: prompts/, calls/, review/ (plan, streamed), questions/, evaluation/, drills/
  modules/study/     study guide and model lesson per topic: cached, validated, references by id
  modules/coach/     the plan wizard: one suggestion per plan field (POST /api/coach/plan-step)
  modules/auth/      accounts and sessions: sign-in, the admin's users, the protection of every route (spec 03)
  infra/cache/      the generated-content cache: one JSON file per item, flushed and renamed, one generation per key
data/             themes-and-syllabus.json (the subjects) and references.json (the curated references)
migrations/       Alembic: env.py, versions/ (0001_accounts); alembic.ini at the root
docker/           api.Dockerfile, web.Dockerfile (Caddy), Caddyfile, entrypoint-api.sh (migrates on start)
docs/system/      how the system works today, one file per domain
docs/             glossary.md, deploy-coolify.md
specs/            01-architecture.md, 02-from-zero.md, 03-accounts.md, 04-visual-identity-the-whiteboard.md
tests/            unit/, integration/ (routes, accounts, the database fixtures), golden/ (prompt wording), factories.py, conftest.py
tools/            function_size.py, docs_coverage.py, openapi.py
web/              Vite + React + TS: src/routes (the four screens), src/modules (guide, themes,
                  rehearsal, history, shell), src/lib (browser adapters, storage, scoring), src/api
                  (client, generated types), src/components; tests/ (Vitest); e2e/ (Playwright)
legacy/           the frozen Claude-artifact version (reference only)
```

## Commands

`make` with no target lists everything.

| Command | Does |
|---|---|
| `make install` | `uv sync --frozen` and `npm ci` in `web/` |
| `make dev-api` | API with reload on port 8771; docs at `/api/docs` |
| `make dev-web` | Vite on port 8772, proxying `/api` and `/health` to the API |
| `make lint` | ruff check and format check, function size cap, import boundaries (backend); eslint and prettier (frontend) |
| `make types` | strict mypy (backend) and `tsc --noEmit` (frontend) |
| `make openapi` / `make web-types` | writes `openapi.json` / also regenerates `web/src/api/types.ts` |
| `make types-check` | fails when `web/src/api/types.ts` is out of date with the backend |
| `make docs` | `tools/docs_coverage.py`: `docs/system/` covers the modules and cites only paths that exist |
| `make test` | `test-back` (pytest with coverage, 99% floor) and `test-web` (Vitest with 60% floors) |
| `make test-back` / `make test-web` | one side only |
| `make build` | typecheck and `vite build` of the frontend |
| `make e2e` | Playwright; starts the API on port 8773 and waits for `/health` (needs `make e2e-browsers` once) |
| `make audit-shots` | Screenshots of every screen at 390/768/1280 px, light and dark, into `web/audit-shots/` (Playwright project `audit`, not in `make e2e`) |
| `make db` / `make db-test` | the local Postgres (compose `db`, host port 5438) / create the test database `ensaio_test` |
| `make migrate` | `alembic upgrade head` on `DATABASE_URL` (the api image migrates on start too) |
| `make admin EMAIL=… NAME=…` | create an administrator; the password is typed twice (never an argument) |
| `make up` / `make down` / `make logs` | local compose: build and start (db, api, web), stop, follow the logs |
| `make check` | everything CI runs, in one command |

Tests for one area: `uv run pytest tests/unit/test_score.py` (backend), `cd web && npx vitest run tests/rehearsal` (frontend).

## Local environment

- Ports of this project: **5438** (Postgres, `DB_PORT`; 5434–5437 belong to other projects), **8771** (API,
  `API_PORT`), **8772** (web, `WEB_PORT`), **8773** (the API that `make e2e` starts, `E2E_PORT`). Other work runs on this machine: do not stop a process you did not start, and
  do not move these ports without the user's say-so. Vite's default 5173 is only used when Vite runs without
  the Makefile.
- The database tests need Postgres: `make db`, then `make db-test` once, then `make test-back`. Without
  `TEST_DATABASE_URL` they skip with a reason; CI runs a Postgres service and must show zero skipped tests.
- No `.env` is versioned. Copy `.env.example` to `.env` and set `OPENROUTER_API_KEY` (without it the panel
  answers 503; the evaluation prompt for another AI still works). Never paste a real key into a file, a doc or a
  commit.
- Real calls to OpenRouter cost money and are not made by the tests. The suite uses `FakeLLM`; never point a
  test at the network.
- The browser tests (`make e2e`) mock the API with `page.route`; they need no model.

## Code rules

**Lint and types**: ruff (line length 110, the rule families in `pyproject.toml`), the 30-line function cap and
the 300-line file cap (`tools/function_size.py`), strict mypy, import-linter contracts (the modules `catalog`
and `panel` do not import each other; other code imports them only through `__init__.py`). Details of the
standard: `~/.claude/skills/project-standard/references/lint-and-types.md`.

**Backend**:
- Postgres 17 through SQLAlchemy async (asyncpg), migrations with Alembic (`migrations/`). The unit of work is the
  request's `DbSession` (`api/core/db.py`): routes and services `flush()`, only the unit of work commits. A write that
  must survive the request's own error returns `error_response`, it does not raise.
- Every `/api` route is behind `require_session` (`api/core/main.py`, `PROTECTED_ROUTERS`); a new router goes there.
  The only public routes are `POST /api/auth/login` and `GET /health`. State-changing requests need the header
  `X-Requested-With: ensaio`. Rules and numbers of accounts: `api/modules/auth/rules.py` (pure, unit-tested).
- Migrations: a model change comes with a new revision in `migrations/versions/`; `tests/integration/test_migrations.py`
  fails when the models and the migrations disagree.
- Every domain error is an `AppError` with a product `detail` in pt-BR and a stable `kind` (see
  `docs/system/panel.md`, "Error mapping"). The response is `application/problem+json`.
- Settings are read once (`settings()`); no secret has a default. Production refuses a missing, short or example key,
  and a missing or local `DATABASE_URL`.
- The model is reached only through `LLMClient` (`api/infra/llm/protocol.py`). Every request has a timeout.
- The score and the elimination are computed in `api/modules/panel/evaluation/score.py` and `build.py`. Never
  trust the model's arithmetic.
- The prompt texts are product content: do not reword them. `tests/golden/` pins them against the legacy page
  and the reviewed snapshots in `tests/golden/golden_prompts/`; a deliberate change updates those files in the
  same commit.
- The module boundaries are the `__init__.py` files: `api/modules/panel/__init__.py`, `catalog`, `study`, `coach`.
  The coach may import the panel's public interface (`LessonContext`); `catalog` and `panel` never import each other.
- Generated content (study guide, model lesson) cites only the ids of `data/references.json`: the model answers
  ids, the server resolves them. A cached item is keyed by its prompt version (`GUIDE_VERSION`,
  `LESSON_VERSION`): change the prompt, bump the version (a change of topic text or references needs no bump: the
  key holds their digest). A model answer is read leniently (`api/infra/llm/json_answer.py`) and refused with a log
  line that names the rule, never the text. `api/infra/cache` writes atomically, one generation
  per key. The tests write the cache in a temporary directory (`CONTENT_CACHE_PATH` in `tests/conftest.py`).

**Frontend** (`web/eslint.config.js` enforces most of it; see `docs/system/frontend.md`, "Rules and guarantees"):
- Modules are imported through their `index.ts`; `components/`, `lib/` and `api/` import no module.
- **Each screen is one whiteboard** (`specs/04-visual-identity-the-whiteboard.md`): the route renders one `Board` from
  `web/src/components/board/` (header, written values, areas, magnet sheets, lines, the ledge), never `Card` (only
  floating surfaces; eslint and `web/tests/skeleton.test.ts` enforce it); one dominant element per screen; one solid green
  action per screen; blue marker = what the candidate wrote, red = the examiners' correction. An area's CSS goes in
  `web/src/styles/<area>.css`; motion only through `web/src/components/motion/` and `--motion-*` tokens; icons only from
  `web/src/components/icons/`. The whole-screen test calls `expectOneBoard()`.
- The craft floor is tested (`web/tests/craft-floor.test.ts`, `keyframes.test.ts`, `focus-outline.test.ts`, copied from
  frontend-standard's `templates/tests/`): no tracked capitals, no middle dot between facts, no `transition-all`, z-index
  only from the `--z-*` scale, fields at 16 px, no `window.confirm`.
- Colours come from the tokens in `web/src/styles.css`, never fixed; numbers and dates through
  `web/src/lib/formatting.ts`; keyboard shortcuts through `useShortcuts`.
- Browser APIs (speech, speech synthesis, audio, storage, download) are used today only in the adapters of
  `web/src/lib/`, so the tests can replace them. No lint rule enforces it yet: keep it that way by hand.
- `web/src/api/types.ts` is generated: change the backend, then `make web-types`. Never edit it by hand.
- The layout works at 390 px wide without horizontal scroll (`web/e2e/mobile.spec.ts`).

## Tests

- **Backend pyramid:** `tests/unit/` (scoring, JSON reading, the client against a mocked HTTP transport,
  settings, the account rules, the password hashing), `tests/integration/` (the routes through `FakeLLM` and the
  real Postgres, one transaction per test rolled back; `make_client` signs in the test administrator; the protection
  test walks the OpenAPI), `tests/golden/` (prompt wording against the legacy page). The suite never calls OpenRouter.
- **Coverage tracer:** `COVERAGE_CORE=sysmon` (the Makefile sets it); the default one misses the lines run inside
  SQLAlchemy's greenlets.
- **Frontend:** `web/tests/` (Vitest, jsdom, Testing Library) with `helpers/screen.tsx` (`renderScreen`, the real
  router) and `helpers/api.ts` (`fakeApi`). **E2E:** `web/e2e/` (Playwright): routes, tabs, the 390 px check and the
  plan flow.
- **A bug comes with a test.** A change to a rule comes with the test that guards it, and the rule goes into
  `docs/system/` with that test's name.
- **Time budget:** `make test-back` and `make test-web` each have a 180 s timeout; CI has a `gate` job that fails
  past 180 s for the whole run (the `test-speed` skill).
- **Mutation testing:** `make mutation` on the functions you changed (tier minimum 80%, see
  `docs/system/operations.md`, "Points of attention").

## Workflow

1. Read the domain's `docs/system/` file (and the spec it came from, in `specs/`).
2. Change + test + documentation (+ glossary, if there is a new domain term).
3. Run only what you touched: `make lint types docs` + the area's tests (`make test-back` / `make test-web`).
   The full suite is `make check`, and CI runs it.
4. Commit on `main`; conventional commit in English describing the behaviour (for example
   `feat(panel): ...`, `fix(frontend): ...`, `docs(system): ...`).

**Large change** (more than ~15 files or more than one area): subagents in parallel by disjoint files (worktrees
when they edit existing code); the main agent integrates and verifies with `make check`.

## Deploy

- Manual, prepared, never run by the repository. Steps and the variables the server must have:
  `docs/deploy-coolify.md`. Production stack: `docker-compose-coolify.yml`.
- The server needs `OPENROUTER_API_KEY` (no default: the deploy fails without it). `LLM_MODEL` and
  `LLM_PROVIDER` are optional. `ENVIRONMENT`, `DATA_PATH` and `DATABASE_URL` are fixed by the compose file; the
  database password is Coolify's generated `SERVICE_PASSWORD_POSTGRES`, never typed.
- The api migrates on start (`MIGRATE_ON_START=true`, `docker/entrypoint-api.sh`). The first administrator is created
  by hand, once, in the api container: `python -m api.cli create-admin` (`docs/deploy-coolify.md`, step 7).
- Only the `web` service gets a domain; its Caddy proxies `/api` and `/health` to the API.
