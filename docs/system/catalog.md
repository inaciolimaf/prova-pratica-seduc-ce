# Catalog

The catalog is the content the rehearsal draws from: the 14 subjects, the ten official themes of 2018 for
each subject (none for AEE, which did not exist in 2018), the 2026 syllabus topics, and the 2018 exam
statistics that the panel is calibrated against. It is read once, when the process starts, from
`data/themes-and-syllabus.json`, and it never changes while the process runs. The spec it came from is
`specs/01-architecture.md` (section "catalog").

## Where it is

| File | Role |
|---|---|
| `api/modules/catalog/__init__.py` | Public interface: `load_catalog`, `load_references`, `SubjectDto`, `TopicDto`, `ReferenceDto`, `STATS_2018`, `resolve_topic`, `allowed_references`, `cite`, `SubjectsDep`, `ReferencesDep`. Other code imports only this. |
| `api/modules/catalog/routes.py` | The three `GET` routes under `/api` |
| `api/modules/catalog/deps.py` | `get_subjects`: reads the subjects that `create_app` stored in `app.state.subjects` |
| `api/modules/catalog/schemas.py` | `SubjectDto` and `Stat2018Dto`, camelCase on the wire (`CamelModel`) |
| `api/modules/catalog/loading/read.py` | `load_catalog`: validates the JSON file and keeps its key order |
| `api/modules/catalog/statistics/rows.py` | `STATS_2018`: the 13 rows of 2018 results |
| `api/modules/catalog/references/load.py` | `load_references` and `ReferenceBook`: the curated references, ids checked unique at start |
| `api/modules/catalog/topics.py` | `resolve_topic` (a topic `{subject, kind, index}`, 404 when unknown), `allowed_references`, `cite` (keeps only allowed ids) |
| `api/modules/catalog/deps.py` | `get_subjects` and `get_references`: what `create_app` stored in `app.state` |
| `data/references.json` | The curated references: `common` (for every subject) and `subjects` (per subject); edited by hand |
| `data/themes-and-syllabus.json` | The only content source of the subjects and themes |
| `tests/integration/test_catalog_routes.py` | Routes, order of the subjects, the 13 statistics rows, lifespan |
| `tests/integration/test_references_route.py` | `GET /api/subjects/{subject}/references` |
| `tests/unit/test_references_and_topics.py` | Loading the references, unique ids, topic resolution and the 404s, `cite` |

## Data

`data/themes-and-syllabus.json` is an object keyed by the subject name, each value
`{ "t2018": [...], "p2026": [...] }`:

| Subject | Themes 2018 | Syllabus 2026 topics |
|---|---|---|
| Arte-Educação | 10 | 16 |
| Atendimento Educacional Especializado (AEE) | 0 | 15 |
| Biologia | 10 | 17 |
| Educação Física | 10 | 20 |
| Filosofia | 10 | 6 |
| Física | 10 | 11 |
| Geografia | 10 | 16 |
| História | 10 | 17 |
| Língua Espanhola | 10 | 16 |
| Língua Inglesa | 10 | 15 |
| Língua Portuguesa | 10 | 14 |
| Matemática | 10 | 19 |
| Química | 10 | 17 |
| Sociologia | 10 | 3 |

The file is the content, so it is edited as content: the order of its keys is the order the subjects
appear in the screens. The file is copied into the Docker image (`DATA_PATH` points at it there, see
`docs/system/operations.md`).

`STATS_2018` (13 rows, one per subject with 2018 themes; AEE is absent) holds the candidates, the
percentage eliminated and the median score out of 25 of the 2018 exam. The values were taken from the
legacy `legacy/build.py`. They are reference data, not computed at runtime.

No database, no migrations, no cache: the catalog lives in memory as `app.state.subjects`.

## Routes

| Method and path | What it does | Errors |
|---|---|---|
| `GET /api/subjects` | Subjects in file order: `[{ name, themes2018, syllabus2026 }]` | none |
| `GET /api/stats-2018` | The 13 statistics rows: `[{ subject, candidates, eliminatedPct, median }]` | none |
| `GET /api/subjects/{subject}/references` | The curated references a generated item of the subject may cite: the common ones, then the subject's: `[{ id, citation }]` | 404 `subject-not-found` |

Both routes have no body and no authentication. They do not call the model.

## How it works

1. `create_app` (in `api/core/main.py`) calls `load_catalog(cfg.data_path)` and stores the result in
   `app.state.subjects`. The served instance is built in `api/core/asgi.py` (`app = create_app()`), so a
   broken file stops the process before any port opens.
2. `load_catalog` validates the bytes with a Pydantic `TypeAdapter` over `dict[str, _SourceSubject]`
   (`t2018` and `p2026` are required lists of text). It builds one `SubjectDto` per key, in file order.
3. `GET /api/subjects` returns the tuple from `get_subjects` as a list. `GET /api/stats-2018` returns
   `STATS_2018`, a constant tuple.
4. The frontend reads both through TanStack Query: `ThemesScreen` and `ThemeStep` use the subjects, and
   `Stats.tsx` on the guide screen uses the statistics (see `docs/system/frontend.md`).

## Rules and guarantees

- **The subjects come in file order.** `tests/integration/test_catalog_routes.py::test_subjects_follow_the_file_order_and_camel_case`
- **The statistics have 13 rows, in camelCase.** `tests/integration/test_catalog_routes.py::test_stats_2018_has_thirteen_rows_with_camel_case`
- **The catalog is loaded at start and not read again per request.** `tests/integration/test_catalog_routes.py::test_lifespan_starts_and_stops`
- **The OpenAPI contract names the fields in camelCase.** `tests/integration/test_openapi.py::test_openapi_lists_the_contract_with_camel_case_fields`
- **Other code imports the catalog only through its interface.** `pyproject.toml`, import-linter contract `interface-catalog`, checked by `make lint`.
- **The catalog does not import the panel.** `pyproject.toml`, import-linter contract `no-cycles` (the modules are independent).

## Topics and references (training from zero)

- **A topic** is `{subject, kind, index}`: `kind` is `t2018` (the 2018 themes) or `p2026` (the syllabus), `index`
  the 0-based position in that list. `resolve_topic` returns a `TopicDto` with the text, or raises a 404 in
  Portuguese (`subject-not-found` for an unknown subject, `topic-not-found` for a kind or index that does not
  exist, such as any 2018 theme of AEE). The study module (`study.md`) and the coach (`coach.md`) use it.
- **Curated references** are read once from `data/references.json` (`REFERENCES_PATH`), by hand. `load_references`
  refuses a file whose ids repeat, so an id always names one citation. `allowed_references(subjects, book,
  subject)` is the common references followed by the subject's own: the only ids a generated item may cite.
  `cite(allowed, ids)` keeps the allowed ids, in order, without repeats; any other id is dropped, so a made-up
  reference never reaches a response.
- At start, `check_reference_subjects` (called by `create_app`) refuses a subject key of the file that is not a catalog
  subject: a typo would drop that subject's references without a sign.
- Guarantees: `tests/unit/test_references_and_topics.py::test_a_repeated_reference_id_stops_the_startup`,
  `::test_a_subject_key_that_the_catalog_does_not_have_is_refused_at_startup`,
  `::test_an_unknown_topic_is_a_404_in_portuguese`, `::test_cite_keeps_only_allowed_ids_in_order_without_repeats`.

## Settings

| Variable | Field | Default | Meaning |
|---|---|---|---|
| `DATA_PATH` | `Settings.data_path` | `data/themes-and-syllabus.json` (relative paths start at the repository root) | The subjects file. See `docs/system/operations.md`. |
| `REFERENCES_PATH` | `Settings.references_path` | `data/references.json` (same rule) | The curated references file. Loaded at start; a bad file stops the process. |

## Points of attention

- **AEE has no 2018 themes.** `themes2018` is an empty list for it. The screens say so and point to the
  2026 syllabus. Do not add invented 2018 themes to fill the gap.
- **The 2026 topics are the syllabus, not the exam.** The 2026 themes of the practical lesson will come
  from these topics (edital 014/2026, subitem 13.2, as the screen states). The list is a guide, not a
  draw of the real exam.
- **The statistics are not recomputed.** Changing `STATS_2018` changes the guide screen; the panel's
  calibration text (`CALIBRATION` in `api/modules/panel/prompts/texts.py`) repeats the same 2018 figures
  as prose, so both places change together.
- **A reference is cited only by id.** The prompts list the ids with their citations; the API resolves them. Adding
  a reference is editing `data/references.json` (its ids must stay unique); no code changes.
- **The "série" (school year) field does not exist anywhere in the catalog.** The lesson has no grade
  because the edital names none (see `specs/01-architecture.md`).
