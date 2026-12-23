# Ensaio da Prova Prática (SEDUC-CE)

**Em português:** ferramenta para treinar a prova prática do concurso de professores da SEDUC-CE 2026: uma aula
de 20 minutos na frente de uma banca, seguida de 5 minutos de arguição. O candidato monta o plano, dá a aula com
o cronômetro escondido e ditado por voz, e uma banca de IA (pedagogo e dois professores da área) lê o plano,
faz perguntas e dá a nota com o barema do edital. Os seus rascunhos e o histórico ficam no seu navegador; o servidor guarda só as contas, criadas pelo administrador, com entrada por e-mail e senha.

---

A rehearsal tool for the practical stage of the SEDUC-CE 2026 teacher exam: a 20-minute lesson in front of a
three-person panel (a pedagogue and two subject teachers), followed by 5 minutes of questions. The candidate
drafts the lesson plan, gives the lesson with a hidden clock and voice dictation, and an AI panel reads the
plan, asks three questions, and grades the lesson with the CEV/UECE 2018 rubric. The score is computed on the
server, behind a sign-in that only an administrator grants (accounts in Postgres); the candidate's drafts and history stay in the browser.

The content (subjects, themes, syllabus, rubric, the 2018 statistics) comes from the public editais of the
exam: **Edital 014/2026** and **Edital 033/2018**, published by SEDUC-CE and SEPLAG. This is an unofficial
study tool, not affiliated with the state government or the examining board.

The system documentation is in [docs/system/](docs/system/README.md); the working rules are in
[CLAUDE.md](CLAUDE.md).

## Where things are

```
api/                FastAPI backend (Python 3.12, uv)
  core/             app, settings, errors, logging, the database session (unit of work)
  infra/llm/        the model client (OpenRouter) and a fake for the tests
  modules/auth/     accounts and sessions: sign-in, the administrator's users, route protection
  modules/catalog/  subjects, themes and 2018 statistics
  modules/panel/    the AI panel: prompts, questions, grading
data/               themes-and-syllabus.json (the subjects and themes)
web/                React frontend (Vite, TypeScript, Tailwind v4, TanStack)
  src/routes/       the four screens: guide, themes, rehearsal, history
  src/modules/      the screens' code
  src/lib/          browser adapters (speech, speech synthesis, storage, download)
  tests/, e2e/      Vitest and Playwright suites
tests/              backend tests: unit, integration, golden (prompt wording)
docs/system/        how the system works today, one file per domain
docs/               glossary, deploy guide
specs/              what was asked and why
docker/             images of the API and the web app (Caddy)
legacy/             the old single-file version, kept frozen as the reference
```

## Run

Needs Python 3.12, [uv](https://docs.astral.sh/uv/), Node 24 and an
[OpenRouter](https://openrouter.ai) key (the panel needs it; the rest works without it).

```bash
make install                              # backend (uv) and frontend (npm) dependencies
cp .env.example .env                      # then set OPENROUTER_API_KEY in .env
make db                                  # Postgres on port 5438 (the accounts); make db-test once
make dev-api                              # API on http://localhost:8771 (docs at /api/docs)
make dev-web                              # in another terminal: the app on http://localhost:8772
```

Open http://localhost:8772. `make` with no target lists every command.

With Docker instead: `make up` builds and starts the database, the API (migrated on start) and the web app (web on
port 8772); `make down` stops them.

The accounts need the database. `make db` starts Postgres on port 5438, `make db-test` creates the test database, and
`make admin EMAIL=you@example.com NAME="Your name"` creates an administrator (the password is typed twice). Then sign in
at http://localhost:8772. The rules of the accounts are in [docs/system/auth.md](docs/system/auth.md).

## Tests

```bash
make test          # backend (pytest, coverage floor 99%; needs make db + make db-test) and frontend (Vitest, floors 60%)
make e2e-browsers  # once per machine: the Chromium of Playwright
make e2e           # browser tests against the production build; starts the API on port 8773
make check         # everything CI runs: lint, types, docs, tests, build, e2e
```

The tests never call the model: the backend uses a scripted fake, and the browser tests mock the API.

## Deploy

The production stack is `docker-compose-coolify.yml`, deployed by hand on Coolify. The steps, and the
variables the server must have, are in [docs/deploy-coolify.md](docs/deploy-coolify.md).

## Specs

| # | Spec | What it decides |
|---|---|---|
| 01 | [architecture](specs/01-architecture.md) | the port of the legacy artifact to the project standard: no database, no login, the panel, the screens, the infra |

## Contributing

Code and documentation are in English; the product text (what the candidate reads) is in Portuguese. Every
domain term comes from [docs/glossary.md](docs/glossary.md). A change to the system comes with its update of
`docs/system/` in the same commit, and `make docs` checks it.
