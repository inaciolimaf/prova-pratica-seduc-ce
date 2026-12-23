# Study

Training from zero (`specs/02-from-zero.md`, sections 1 and 2): for someone who knows nothing about the theme
or about how a lesson is built, two generated texts per topic. The **study guide** (`Estudar o tema`) explains
the theme in plain words, with the key concepts, an everyday example, the common mistakes and the questions
the panel may ask. The **model lesson** (`Aula modelo`) is a complete 20-minute lesson on the theme: the cut,
the plan, a minute-by-minute script (what to say and what to write on the board) and why each choice meets the
rubric. Both are made by the model once, cached on the server, and read back for everyone after that.

## Where it is

| File | Role |
|---|---|
| `api/modules/study/__init__.py` | Public interface: the router, mounted by `api/core/main.py` |
| `api/modules/study/routes.py` | The four routes under `/api/topics/{subject}/{kind}/{index}` |
| `api/modules/study/deps.py` | `get_llm_or_none` (the model may be absent for a cached item), `require_llm` (503 when it is needed and absent), `get_cache` |
| `api/modules/study/schemas.py` | `GuideDto`, `LessonDto` and their parts; the count rules and the 0–20 script rule are validators here |
| `api/modules/study/prompts.py` | The prompts (pt-BR, for a beginner) and `GUIDE_VERSION` / `LESSON_VERSION` (part of the cache key) |
| `api/modules/study/guide.py` | `parse_guide` and `generate_guide`: the model's answer, its references resolved by id |
| `api/modules/study/lesson.py` | `parse_lesson` and `generate_lesson`: the same for the model lesson; the plan's references text is built from the citations |
| `api/modules/study/cached.py` | `read_cached` (404 `not-generated`) and `generate_cached` (one generation per key, validated on read) |
| `api/modules/study/calls.py` | `ask_json`: one call, LLM errors as product text, one retry on an invalid answer |
| `api/modules/study/errors.py` | The module's failures as `AppError` with pt-BR `detail` and a stable `kind` |
| `api/infra/cache/store.py` | `ContentCache`: the file store, atomic writes, one generation per key (an `asyncio.Lock` per key) |
| `api/infra/cache/keys.py` | `content_key`: `<feature>/<sha1 of the parts>`; the prompt version is the last part |
| `api/modules/catalog/topics.py` | `resolve_topic` and `allowed_references` (the only ids a generated item may cite), used here |
| `tests/integration/test_study_routes.py` | The four routes against `FakeLLM`: shapes, retries, curated references, cache, concurrency, 404s |
| `tests/unit/test_study_parsing.py` | The parsers: counts, references, the script rule, fenced and prose-wrapped answers |
| `tests/unit/test_content_cache.py` | The store: keys, atomic writes, failed writes, one generation per key |

## Data

The cache is the only storage (no database). One JSON file per item under `CONTENT_CACHE_PATH` (default
`var/content-cache`, a directory git-ignored; a named volume in both compose files, see `operations.md`):

- key: `study/<sha1>` for the guide and `model-lesson/<sha1>` for the lesson, where the sha1 is over
  `subject|kind|index|PROMPT_VERSION`; changing a prompt changes the version, so the old answers are not found;
- the file is the item's JSON (camelCase, the same shape the API sends); a write goes to a temporary file in the
  same directory and is renamed into place, so a reader never sees half of an item;
- nothing expires and nothing is deleted by the app: removing a file (or the volume) makes it generate again.

Curated references come from `data/references.json` (`REFERENCES_PATH`), read once at start by the catalog
(see `catalog.md`). The model answers with **ids** only; `cite` keeps the allowed ones and resolves them to
`{id, citation}`. Nothing else is ever written as a citation.

## Routes

| Method and path | What it does | Errors (problem+json `kind`) |
|---|---|---|
| `GET /api/topics/{subject}/{kind}/{index}/study` | The cached guide | 404 `not-generated`; 404 `subject-not-found`, `topic-not-found` |
| `POST /api/topics/{subject}/{kind}/{index}/study` | Makes the guide, or returns the cached one (no model call then) | 503 `ai-not-configured` (only when it has to generate), `ai-unavailable`; 429 `rate-limited`; 502 `invalid-answer`; 404 as above |
| `GET /api/topics/{subject}/{kind}/{index}/model-lesson` | The cached model lesson | 404 `not-generated`, as above |
| `POST /api/topics/{subject}/{kind}/{index}/model-lesson` | Makes the model lesson, or returns the cached one | as the guide's POST |

`{kind}` is `t2018` or `p2026`; `{subject}` is URL-encoded (`Língua%20Inglesa`); `{index}` is the 0-based
position in that list of `data/themes-and-syllabus.json`. The frontend calls the `GET` first and offers
"Gerar explicação" only on 404, so a topic is paid for once.

## Shapes

- **Guide** (`GuideDto`): `topic` (`{subject, kind, index, text}`), `essentials` (3–6 strings),
  `keyConcepts` (4–8 `{term, meaning}`), `everydayExample`, `commonMistakes` (3–5), `likelyQuestions` (exactly 3
  `{question, answer}`), `references` (1–3 `{id, citation}`), `generatedAt`.
- **Model lesson** (`LessonDto`): `topic`, `cut`, `plan` (`objectives`, `content`, `methodology`, `assessment`,
  `references` = the resolved citations, one per line), `script` (`{fromMin, toMin, phase, say, board}`; `phase` is
  one of `abertura`, `introdução`, `desenvolvimento`, `atividade`, `síntese`), `board` (`left`, `center`,
  `right`), `whyItWorks` (2–4 strings).

## How it works

1. `GET`: `resolve_topic` (404 when the subject, the kind or the index does not exist), then `read_cached`: the
   file, validated again by the DTO; no file means 404 `not-generated`. No model is needed.
2. `POST`: the same resolution, then `generate_cached`. `ContentCache.get_or_create` takes the lock of the key:
   a second request for the same key waits, then reads the item the first one wrote. The generation runs
   `ask_json`: the prompt lists the allowed references (common ones and the subject's); the answer goes through
   `parse_guide` or `parse_lesson`; an invalid answer is asked again once (`ATTEMPTS = 2`), then 502.
3. The model is only asked on a cache miss: a `POST` for a cached topic answers without a key.

## Rules and guarantees

- **A guide has the counts of the spec**: `tests/unit/test_study_parsing.py::test_a_guide_that_breaks_a_rule_is_not_accepted`.
- **A script covers 0–20 with no gap, no overlap and no empty segment**: `test_the_script_must_cover_the_twenty_minutes_exactly`,
  `tests/integration/test_study_routes.py::test_a_lesson_script_with_a_gap_is_asked_again_then_refused`.
- **Only curated references are cited, resolved by id**: `tests/integration/test_study_routes.py::test_post_makes_the_guide_with_curated_references_only`,
  `tests/unit/test_study_parsing.py::test_a_guide_keeps_at_most_three_references`.
- **A cache hit makes no model call**: `tests/integration/test_study_routes.py::test_the_cached_guide_is_read_back_and_costs_no_second_model_call`.
- **Concurrent requests generate once**: `tests/integration/test_study_routes.py::test_concurrent_requests_for_one_topic_generate_once`,
  `tests/unit/test_content_cache.py::test_concurrent_requests_for_one_key_run_the_generation_once`.
- **A failed generation stores nothing**: `tests/unit/test_content_cache.py::test_a_failed_generation_stores_nothing_and_the_next_one_runs`.
- **A failed write leaves no file behind**: `tests/unit/test_content_cache.py::test_a_failed_write_leaves_nothing_and_raises`.
- **The prompts are pinned**: `tests/golden/test_prompt_text.py::test_every_pinned_prompt_matches_its_reviewed_snapshot`
  (`study_guide.txt`, `model_lesson.txt` in `tests/golden/golden_prompts/`).

## Settings

| Variable | Field | Default | Meaning |
|---|---|---|---|
| `REFERENCES_PATH` | `Settings.references_path` | `data/references.json` | The curated references (see `catalog.md`) |
| `CONTENT_CACHE_PATH` | `Settings.content_cache_path` | `var/content-cache` | Where the generated items are kept (see `operations.md`) |

## Points of attention

- **The item is validated again when it is read.** A file edited by hand that breaks a rule is an error (500),
  not silently accepted; delete the file to generate it again.
- **The version of a prompt is a constant.** Changing the wording of `guide_prompt` or `lesson_prompt` without
  bumping `GUIDE_VERSION` or `LESSON_VERSION` keeps serving the old answers from the cache.
- **Locks are per process.** The API runs one worker; with several workers the "generate once" guarantee would
  have to move to the file system.
- **The plan's references of the lesson are a text built by the server**, not something the model wrote.
- **The error texts repeat the panel's mapping** (`api/modules/study/errors.py` next to `api/modules/panel/calls/errors.py`):
  same statuses, the wording says "IA" instead of "banca IA". The modules do not import each other, so the copy is
  deliberate; if a third module needs it, move it to `api/infra/llm`.
