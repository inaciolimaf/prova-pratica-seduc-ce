# Coach

The plan wizard (`Montar com ajuda`, `specs/02-from-zero.md`, section 3): one question per field of the lesson
plan, a short explanation of what the field is, and the model's suggestion for it with two or three reasons
and up to three alternatives. The candidate keeps their own words in the box and decides what to use. The
suggestion is never saved by the server: the coach is stateless and not cached.

## Where it is

| File | Role |
|---|---|
| `api/modules/coach/__init__.py` | Public interface: the router, mounted by `api/core/main.py` |
| `api/modules/coach/routes.py` | `POST /api/coach/plan-step` |
| `api/modules/coach/schemas.py` | `PlanStepRequest` (`context`, `step`, `notes`, at most 2000 characters), `PlanStepDto`, the `PlanStep` values |
| `api/modules/coach/prompts.py` | The prompt: a patient coach, one field, the step's own instruction (`STEP_TEXT`) |
| `api/modules/coach/step.py` | `parse_step` and `plan_step`: the model's answer read leniently and checked, the references step built from the file; `ask_json` from `api/infra/llm/ask.py` |
| `api/modules/coach/deps.py` | `get_llm`: the model client, or 503 when there is none |
| `api/modules/coach/errors.py` | The module's failures as `AppError` (pt-BR `detail`, stable `kind`) |
| `tests/integration/test_coach_routes.py` | The route against `FakeLLM`: shapes, references, retries, 404, 422, errors |
| `tests/unit/test_coach_and_drill_parsing.py` | `parse_step`: lists cut to their maximum, a text read as one option, references only from the allowed ids |

## Routes

| Method and path | What it does | Errors (problem+json `kind`) |
|---|---|---|
| `POST /api/coach/plan-step` | A suggestion for one field: `{ suggestion, tips, options }` | 422 `validation` (unknown `step`); 503 `coach-not-configured`, `coach-unavailable`; 429 `rate-limited`; 502 `invalid-answer`; 404 `subject-not-found` (every step); 422 `validation` (`notes` over 2000 characters) |

Body: `context` is the lesson as the panel reads it (`LessonContext`, see `panel.md`), `step` is one of `cut`,
`objectives`, `content`, `methodology`, `assessment`, `references`, and `notes` is what the candidate wrote for
that field (may be empty, at most 2000 characters). The answer's `tips` are 2–3 short non-empty reasons (a fourth
tip is cut, not refused); `options` are 0–3 alternatives.

## How it works

1. `plan_step_route` checks the subject exists on every step (404 otherwise); only the `references` step gets the
   allowed references, the other steps cite nothing.
2. `plan_step_prompt` builds the prompt: the step's instruction, what the candidate already wrote (or
   "(nada ainda)"), the lesson context (`lesson_context` from the panel) and, for the references step, the
   allowed ids with their citations.
3. `ask_json` asks the model; `parse_step` reads the answer leniently (`ModelStep`, the rules of
   `api/infra/llm/json_answer.py`, see `study.md`, "What the model's answer may look like") and then checks it with
   `PlanStepDto`. A
   references step keeps the allowed ids only (up to three), and its `suggestion` is the citations joined by a
   line break, never the model's text; its `options` are empty.

## Rules and guarantees

- **A references suggestion is built from the curated citations only**: `tests/integration/test_coach_routes.py::test_the_references_step_is_built_only_from_the_curated_citations`.
- **A references step with no allowed id is asked again, then refused**: `test_a_references_step_with_no_allowed_id_is_asked_again_then_502`,
  `tests/unit/test_coach_and_drill_parsing.py::test_the_references_step_without_an_allowed_id_is_not_accepted`.
- **The tips have 2 or 3 items**: `test_an_answer_with_one_tip_is_asked_again_then_502`; four tips keep three:
  `tests/unit/test_coach_and_drill_parsing.py::test_a_plan_step_with_four_tips_keeps_three_and_is_not_refused`.
- **Every step checks the subject**: `tests/integration/test_input_limits.py::test_a_coach_step_with_an_unknown_subject_is_404_on_every_step`.
- **Notes are capped at 2000 characters**: `tests/integration/test_input_limits.py::test_notes_longer_than_2000_characters_are_refused_in_portuguese`.
- **An unknown step is refused before any model call**: `test_an_unknown_step_is_refused_before_any_call`.
- **The prompts are pinned**: `tests/golden/golden_prompts/coach_objectives.txt` and `coach_references.txt`,
  through `tests/golden/test_prompt_text.py::test_every_pinned_prompt_matches_its_reviewed_snapshot`.

## Settings

None of its own: it uses `OPENROUTER_API_KEY` (see `operations.md`) and the catalog's references (see `catalog.md`).

## Points of attention

- **The coach reads the lesson through the panel's public interface** (`api.modules.panel`: `LessonContext`,
  `lesson_context`). That is the one allowed edge between two domain modules; `import-linter` keeps it to the
  package, and `catalog` and `panel` still do not import each other.
- **Not cached, not stored.** Each request is a new model call, by design: the candidate edits the answer.
- **The error texts are the coach's own**, passed to the shared `ask_json` as `LLM_ERRORS` (see `study.md`, last point).
