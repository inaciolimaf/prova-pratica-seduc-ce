# 01 — Architecture and port to the project standard

The rehearsal tool for the SEDUC-CE 2026 teacher exam, practical stage (a 20-minute lesson in front of a
three-person panel), was a single HTML file built as a Claude artifact (`legacy/`). This spec ports it to
the project standard (https://github.com/inaciolimaf/project-standard: skills `project-standard`,
`frontend-standard`, `test-speed`, `mutation-testing`, installed in `~/.claude/skills/`). Reference
project already following it on this machine: `../balcao`.

**The behaviour and the copy of the product must stay the same as `legacy/src/template.html`.** Product
text is Brazilian Portuguese; code, files, API, comments, docs and commits are English (see
`docs/glossary.md`).

## Shape

- **No database, no login.** The candidate's drafts and rehearsal history live in the browser
  (`localStorage`), as before. Skip Postgres, Alembic, auth, unit of work.
- `api/` — FastAPI modular monolith (`api/core`, `api/infra`, `api/modules/<domain>`), Python 3.12, uv.
- `web/` — Vite + React + TS strict + Tailwind v4 + TanStack Router + TanStack Query.
- `data/themes-and-syllabus.json` — the only content source: `{ "<subject>": { "t2018": [..10 themes],
  "p2026": [..syllabus topics] } }` (14 subjects, AEE has no 2018 themes). It is read by the API.

## Backend modules

### `catalog` — subjects, themes, 2018 statistics
- `GET /api/subjects` → `[{ "name": str, "themes2018": [str], "syllabus2026": [str] }]` (key order as
  in the JSON file).
- `GET /api/stats-2018` → `[{ "subject": str, "candidates": int, "eliminatedPct": float, "median": float }]`
  (values from `legacy/build.py`, 13 rows).
- Loaded once at startup from `data/themes-and-syllabus.json` (path in settings, default relative to the
  repo root).

### `panel` — the AI examining panel
All prompts, the RULES and the BAREMA (rubric) text move from the legacy JS to Python, verbatim
(Portuguese, they are product content sent to the model). Request bodies use one shared schema:

```
LessonContext = { subject, themeLabel, theme, cut (recorte), plan: { objectives, content, methodology,
                  assessment, references } }
```

- `POST /api/panel/plan-review` body `LessonContext` → **streamed** `text/plain` (chunks as the model
  writes). Same prompt as legacy `#btn-revisar`.
- `POST /api/panel/questions` body `LessonContext + { transcript }` → `[{ "who": str, "question": str }]`
  (3 items). Same prompt as legacy `#btn-perguntas`; the JSON answer is parsed and validated server-side.
- `POST /api/panel/evaluation` body `LessonContext + { transcript, durationSec, metrics: { words, wpm,
  fillers: [[word, count]] }, questions: [{who, question, answer}] }` → the evaluation object of the legacy
  prompt (`offTopic`, `eliminationAlert`, `pedagogical[5]`, `specific1[5]`, `specific2[5]`, `structure`,
  `time`, `board`, `questioning`, `strengths`, `improvements[{problem, fix}]`, `nextRehearsal`,
  `summary`), with grades clamped server-side (pedagogical 0–1.5, specific 0–3.5) and the final score
  computed server-side: `pedagogical sum + mean of the two specific sums` (0–25). The model is still asked
  for the legacy Portuguese JSON keys; the module maps them to the English API fields.
- `POST /api/panel/evaluation-prompt` same body → `{ "prompt": str }` (for "Copiar pedido para outra IA").
- Errors: model unavailable → 503 `{detail}` in Portuguese; rate limited upstream → 429; invalid JSON
  from the model after one retry → 502.

### `api/infra/llm`
- `LLMClient` protocol: `stream(prompt) -> AsyncIterator[str]`, `complete(prompt) -> str`.
- `OpenRouterClient` (httpx async, `timeout` always set, OpenAI-compatible chat completions with
  `stream: true`, optional `provider: {order: [..], allow_fallbacks: true}`).
- `FakeLLM` — deterministic, used by every test; the suite never calls the network.
- Settings (pydantic-settings): `OPENROUTER_API_KEY` (SecretStr, required when `ENVIRONMENT=production`,
  ≥ 32 chars, not equal to `.env.example`), `LLM_MODEL` (default `deepseek/deepseek-v4-flash`),
  `LLM_PROVIDER` (default `deepinfra`), `ENVIRONMENT` (`development`|`production`|`test`),
  `DATA_PATH`. In development without a key the panel endpoints answer 503 with a clear message.

### `GET /health` → `{ "status": "ok" }`.

## Frontend

Routes (TanStack Router, `defaultErrorComponent` + `defaultPendingComponent`):
`/` Como funciona (the guide), `/temas`, `/simulado`, `/historico`. Same four tabs and content as legacy.

Modules under `web/src/modules/`: `guide`, `themes`, `rehearsal` (stepper: theme draw → plan → lesson with
hidden 20-min timer, beep at 15 min option, dictation → questioning with 5-min clock → evaluation),
`history`, `shell` (header/tabs). Browser-only capabilities behind small adapters in
`web/src/lib/` so tests can fake them: `speech.ts` (Web Speech API dictation, pt-BR / en-US / es-ES by
subject), `voice.ts` (speechSynthesis), `download.ts` (plan as `.doc`, Verdana 9 model of CEV/UECE),
`storage.ts` (versioned localStorage key, schema-checked on read). Local metrics (word count, words per
minute, filler words) stay in the browser (`rehearsal/metrics.ts`) and are unit tested.

Visual identity: keep the legacy one (dark, Bricolage Grotesque headings + Atkinson Hyperlegible text,
its palette) expressed as tokens with light and dark, per `frontend-standard`.

The **série (school year) field was removed on purpose** (2026-12-22): the edital names no grade for
the lesson. Do not bring it back.

## Infra and docs

Local `docker-compose.yml`, `docker-compose-coolify.yml`, `docker/api.Dockerfile`,
`docker/web.Dockerfile` (Caddy, proxy `/api` and `/health`), `Makefile` with `help`, GitHub Actions CI
(`check`, `back`, `web`, `e2e`, `gate` 180 s), `CLAUDE.md`, `docs/system/`, `docs/glossary.md`,
`docs/deploy-coolify.md`, `README.md`. Deploy is prepared, never executed.
