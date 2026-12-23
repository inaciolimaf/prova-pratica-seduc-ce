# System documentation

How the rehearsal tool works **today**, one file per domain. The specs (`specs/`) say what was asked and why;
these files say what the code does. Every change to the system updates the domain's file in the same commit.
`make docs` checks that every module, core file, infra package, frontend route and screen module is cited
here, and that every path cited here exists (`tools/docs_coverage.py`).

| File | Domain | Covers |
|---|---|---|
| [auth.md](auth.md) | Accounts and sessions | sign-in, sign-out, the password change, the administrator's users, the attempt limit, the session length, the protection of every route, the first administrator (`api/modules/auth/`, `api/core/db.py`, `api/cli.py`, `migrations/`) |
| [catalog.md](catalog.md) | Catalog | the 14 subjects, the 2018 themes, the 2026 syllabus, the 2018 statistics, topics and the curated references (`api/modules/catalog/`, `data/`) |
| [panel.md](panel.md) | Examining panel | the four model routes, the two drill routes, prompts, rubric, scoring, error mapping, streaming marker, the model client (`api/modules/panel/`, `api/infra/llm/`) |
| [frontend.md](frontend.md) | Frontend | routes, screens, browser adapters, localStorage schema, API client, tokens, tests, lint rules (`web/`) |
| [study.md](study.md) | Study | the study guide and the model lesson of a topic, made once and cached; the cache itself (`api/modules/study/`, `api/infra/cache/`) |
| [coach.md](coach.md) | Coach | the plan wizard: one suggestion, reasons and alternatives per plan field (`api/modules/coach/`) |
| [operations.md](operations.md) | Operations | the API core (app, settings, errors, logs), environment variables, Docker and Compose, Makefile, quality configuration, CI, deploy pointer (`api/core/`, `docker/`, `Makefile`, `.github/`) |

Spec of the system: [specs/01-architecture.md](../../specs/01-architecture.md). Domain terms (product
Portuguese → code names): [docs/glossary.md](../glossary.md). Deploy steps: [docs/deploy-coolify.md](../deploy-coolify.md).

## Template for a domain file

A new domain gets a file of its own (100 to 300 lines, dense) and a line in the table above. Sections that do
not apply are dropped.

```markdown
# <Domain>

What it is, for whoever uses it, in one paragraph; the spec it came from.

## Where it is

| File | Role |
|---|---|
| `path/to/file.py` | what it does |

## Data

Tables and the migration that created them; files on disk; caches. ("No database" when there is none.)

## Routes

| Method and path | What it does | Errors (problem+json `kind`) |
|---|---|---|

## How it works

The main flows, in order, with the function names.

## Rules and guarantees

Each invariant, with the test or lint rule that guarantees it: `tests/<file>.py::<name>`.

## Settings

The domain's environment variables (see `operations.md` for the full list).

## Points of attention

Pitfalls, non-obvious decisions, divergences from the spec.
```

## Update rule

- **The system changed, the documentation changes in the same commit.** A route, a file, a rule, an
  environment variable, a Makefile target: the domain's file here.
- **Read before touching.** Before changing a domain, read its file.
- **Tidy when passing through.** Fix what is outdated, duplicated or confusing in any documentation file,
  even outside the task.
- **Names as in the code**, in backticks, relative to the repository root. Product text quoted here
  (a button label, an error `detail`) stays in Portuguese.
- **Divergence from the spec** is recorded here under "Points of attention"; the spec is not rewritten.
- Guarantee: `make docs`, also in CI.
