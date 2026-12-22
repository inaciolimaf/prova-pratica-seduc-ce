# Catalog

The catalog is the content the rehearsal draws from: the 14 subjects, the ten official themes of 2018 for
each subject (none for AEE, which did not exist in 2018), the 2026 syllabus topics, and the 2018 exam
statistics that the panel is calibrated against. It is read once, when the process starts, from
`data/themes-and-syllabus.json`, and it never changes while the process runs. The spec it came from is
`specs/01-architecture.md` (section "catalog").

## Where it is

| File | Role |
|---|---|
| `api/modules/catalog/__init__.py` | Public interface: `load_catalog`, `SubjectDto`, `Stat2018Dto`, `STATS_2018`. Other code imports only this. |
| `api/modules/catalog/routes.py` | The two `GET` routes under `/api` |
| `api/modules/catalog/deps.py` | `get_subjects`: reads the subjects that `create_app` stored in `app.state.subjects` |
| `api/modules/catalog/schemas.py` | `SubjectDto` and `Stat2018Dto`, camelCase on the wire (`CamelModel`) |
| `api/modules/catalog/loading/read.py` | `load_catalog`: validates the JSON file and keeps its key order |
| `api/modules/catalog/statistics/rows.py` | `STATS_2018`: the 13 rows of 2018 results |
| `data/themes-and-syllabus.json` | The only content source of the subjects and themes |
| `tests/integration/test_catalog_routes.py` | Routes, order of the subjects, the 13 statistics rows, lifespan |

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

## Settings

| Variable | Field | Default | Meaning |
|---|---|---|---|
| `DATA_PATH` | `Settings.data_path` | `data/themes-and-syllabus.json` (relative paths start at the repository root) | The subjects file. See `docs/system/operations.md`. |

## Points of attention

- **AEE has no 2018 themes.** `themes2018` is an empty list for it. The screens say so and point to the
  2026 syllabus. Do not add invented 2018 themes to fill the gap.
- **The 2026 topics are the syllabus, not the exam.** The 2026 themes of the practical lesson will come
  from these topics (edital 014/2026, subitem 13.2, as the screen states). The list is a guide, not a
  draw of the real exam.
- **The statistics are not recomputed.** Changing `STATS_2018` changes the guide screen; the panel's
  calibration text (`CALIBRATION` in `api/modules/panel/prompts/texts.py`) repeats the same 2018 figures
  as prose, so both places change together.
- **The "série" (school year) field does not exist anywhere in the catalog.** The lesson has no grade
  because the edital names none (see `specs/01-architecture.md`).
