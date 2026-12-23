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
| `api/modules/study/cached.py` | `item_key` (the cache key, with `content_digest` of the topic text and references), `read_cached` (404 `not-generated`; an invalid stored item is treated as missing) and `generate_cached` (one generation per key, validated on read) |
| `api/modules/study/errors.py` | The module's failures as `AppError` with pt-BR `detail` and a stable `kind`; `LLM_ERRORS`, the product text `ask_json` needs |
| `api/infra/llm/ask.py` | `ask_json` (one call, failures as the module's product text, one retry on a refused answer) and `ProductErrors`; shared by study, coach and panel |
| `api/infra/llm/json_answer.py` | The lenient readers of a model answer: `model_object` (snake_case keys), `text_list` (a text split into items, a long list cut), `ModelText`, `ModelMinute`, `rejected` (the log of a refused answer) |
| `api/infra/cache/store.py` | `ContentCache`: the file store; writes are flushed (`fsync`) then renamed; file I/O in a thread; one generation per key (an `asyncio.Lock` per key) |
| `api/infra/cache/keys.py` | `content_key`: `<feature>/<sha1 of the parts>`; the parts are topic, digest and prompt version |
| `api/modules/catalog/topics.py` | `resolve_topic` and `allowed_references` (the only ids a generated item may cite), used here |
| `tests/integration/test_study_routes.py` | The four routes against `FakeLLM`: shapes, retries, curated references, cache, concurrency, 404s |
| `tests/unit/test_study_parsing.py` | The parsers: counts, references, the script rule, fenced and prose-wrapped answers |
| `tests/unit/test_model_answer_tolerance.py` | What the lenient readers accept (split texts, snake/camel keys, minutes as text, phase labels) and what they still refuse |
| `tests/unit/test_real_answers.py` | The six answers of the real model (`tests/fixtures/real_answers/`): every one reads into the output contract |
| `tests/unit/test_study_cache_keys.py` | The key changes with the topic text and with the references (id and citation) |
| `tests/integration/test_study_cache_repair.py` | An invalid stored item: GET 404 `not-generated`, POST makes it again and overwrites it |
| `tests/unit/test_content_cache.py` | The store: keys, atomic writes, failed writes, one generation per key |

## Data

The cache is the only storage of the generated content (the accounts are the database's; see `auth.md`). One JSON file per item under `CONTENT_CACHE_PATH` (default
`var/content-cache`, a directory git-ignored; a named volume in both compose files, see `operations.md`):

- key: `study/<sha1>` for the guide and `model-lesson/<sha1>` for the lesson, where the sha1 is over
  `subject|kind|index|DIGEST|PROMPT_VERSION`. The `DIGEST` (16 hex characters) covers the topic text and the
  references the topic may cite (id and citation). Changing a prompt changes the version, and editing a topic or
  a reference changes the digest: either way the old answers are not found;
- the file is the item's JSON (camelCase, the same shape the API sends); a write goes to a temporary file in the
  same directory, is flushed to disk (`fsync`) and renamed into place, so a reader never sees half of an item and a
  crash does not leave an empty one;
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

- **Guide** (`GuideDto`): `topic` (`{subject, kind, index, text}`), `essentials` (3–6 non-empty strings),
  `keyConcepts` (4–8 `{term, meaning}`), `everydayExample`, `commonMistakes` (3–5), `likelyQuestions` (exactly 3
  `{question, answer}`), `references` (1–3 `{id, citation}`), `generatedAt`. Every text is non-empty.
- **Model lesson** (`LessonDto`): `topic`, `cut`, `plan` (`objectives`, `content`, `methodology`, `assessment`,
  `references` = the resolved citations, one per line), `script` (`{fromMin, toMin, phase, say, board}`; `phase` is
  one of `abertura`, `introdução`, `desenvolvimento`, `atividade`, `síntese`), `board` (`left`, `center`,
  `right`), `whyItWorks` (2–4 strings). Every text is non-empty.

## How it works

1. `GET`: `resolve_topic` (404 when the subject, the kind or the index does not exist), then `read_cached`: the
   file, validated again by the DTO; no file means 404 `not-generated`. No model is needed.
2. `POST`: the same resolution, then `generate_cached`. `ContentCache.get_or_create` takes the lock of the key:
   a second request for the same key waits, then reads the item the first one wrote. The generation runs
   `ask_json` (`api/infra/llm/ask.py`): the prompt lists the allowed references (common ones and the subject's);
   the answer goes through `parse_guide` or `parse_lesson`; a refused answer is asked again once
   (`ATTEMPTS = 2`), then 502.

### What the model's answer may look like

`parse_guide` and `parse_lesson` read the answer with the lenient types of `api/infra/llm/json_answer.py`, then
the DTO checks the result. What is accepted, all of it observed in real answers (the six in
`tests/fixtures/real_answers/`, which were refused before this change: five of six returned 502):

- keys in snake_case or camelCase (`key_concepts` and `keyConcepts`), at any depth;
- a list written as one text: split into its blank-line paragraphs, else its lines, else its sentences grouped
  into the largest count the rule allows (`essentials` of 3–6, `whyItWorks` of 2–4); bullets are removed;
- a list longer than its maximum is cut to the maximum (tips, concepts, mistakes, questions, references); a list
  shorter than its minimum is refused;
- numbers and booleans as text, a list where a text goes (joined with `; `), `null` as `""`;
- minutes as text or as floats (`"2"`, `2.0`, `"2,5"` rounds to 3); the script is sorted by its start before the
  coverage is checked, so a script given out of order is accepted;
- phase labels in any case or with accents (`Introdução`, `CONCLUSÃO`, `Exercício`); an unknown label is refused;
- a blank item is dropped before the count, and an empty text is refused (the DTO never sends an empty text).

Still refused: a missing key, a count below the minimum, an unknown phase, a real gap or overlap in the script, a
script that does not reach the 20th minute, no reference id that is allowed, and any value of another type.
Each refusal is logged (`llm.answer_rejected`) with the field and the rule, never with the text of the answer.
3. The model is only asked on a cache miss: a `POST` for a cached topic answers without a key.

## Rules and guarantees

- **A guide has the counts of the spec**: `tests/unit/test_study_parsing.py::test_a_guide_that_breaks_a_rule_is_not_accepted`.
- **A script covers 0–20 with no gap, no overlap and no empty segment**: `test_the_script_must_cover_the_twenty_minutes_exactly`,
  `tests/integration/test_study_routes.py::test_a_lesson_script_with_a_gap_is_asked_again_then_refused`.
- **Only curated references are cited, resolved by id**: `tests/integration/test_study_routes.py::test_post_makes_the_guide_with_curated_references_only`,
  `tests/unit/test_study_parsing.py::test_a_guide_keeps_at_most_three_references`.
- **A stored item that no longer checks is treated as missing**: `tests/integration/test_study_cache_repair.py`.
- **The key changes with the topic text and the references**: `tests/unit/test_study_cache_keys.py`.
- **Real answers read into the contract**: `tests/unit/test_real_answers.py`; the lenient rules: `tests/unit/test_model_answer_tolerance.py`.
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

- **The item is validated again when it is read.** A stored file that breaks a rule is treated as missing: the GET
  says not generated (404), and the POST makes it again and overwrites it. The refusal is logged
  (`study.cache_item_invalid`).
- **The version of a prompt is a constant.** Changing the wording of `guide_prompt` or `lesson_prompt` without
  bumping `GUIDE_VERSION` or `LESSON_VERSION` keeps serving the old answers from the cache. A change of the topic
  text or of the references does not need a bump: the digest in the key covers it.
- **Locks are per process.** The API runs one worker; with several workers the "generate once" guarantee would
  have to move to the file system.
- **The plan's references of the lesson are a text built by the server**, not something the model wrote.
- **The error texts are the module's own.** `api/modules/study/errors.py` passes its product text to the shared
  `ask_json` (`api/infra/llm/ask.py`), the same mechanics as the coach and the panel; the wording says "IA" instead
  of "banca IA". The modules do not import each other, so the product text stays per module.
