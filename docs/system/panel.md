# Panel

The examining panel is an AI that plays the three examiners of the SEDUC-CE practical lesson: a pedagogue
and two subject teachers. It reads the lesson the candidate typed or dictated, asks three questions after
it, and grades it with the CEV/UECE 2018 rubric (edital 033/2018, the same board as the 2026 edital
014/2026). The prompts are product text in Portuguese, copied from the legacy page
(`legacy/src/template.html`); the grades and the final score are computed by the server, never taken from
the model as they are. Spec: `specs/01-architecture.md`, section "panel". Glossary: "Banca IA", "Barema",
"Arguição", "Avaliação pedagógica", "Avaliação específica".

## Where it is

| File | Role |
|---|---|
| `api/modules/panel/__init__.py` | Public interface (the router is mounted by `api/core/main.py`) |
| `api/modules/panel/routes.py` | The four `POST` routes under `/api/panel` |
| `api/modules/panel/deps.py` | `get_llm`: the model client from `app.state.llm`, or 503 when there is none |
| `api/modules/panel/schemas.py` | Request and response models (`LessonContext`, `QuestionsRequest`, `EvaluationRequest`, `EvaluationDto`...) |
| `api/modules/panel/prompts/texts.py` | The prompt texts (RULES, BAREMA, CALIBRATION, LIMITS, task and format texts), verbatim from the legacy page |
| `api/modules/panel/prompts/context.py` | `lesson_context`: the lesson as the legacy page wrote it for the model |
| `api/modules/panel/prompts/builders.py` | Builds the prompt of each call and the transcript limits |
| `api/modules/panel/calls/errors.py` | The panel's failures as `AppError` with product text (pt-BR) and a stable `kind`; `LLM_ERRORS`, the product text the shared `ask_json` (`api/infra/llm/ask.py`) needs |
| `api/modules/panel/review/stream.py` | `start_review`: the plan review streamed as text |
| `api/modules/panel/questions/generate.py` | `generate_questions`: the three questions |
| `api/modules/panel/questions/answer.py` | `parse_questions`: maps the model's keys to `who` / `question` |
| `api/modules/panel/drills/feedback.py` | `drill_feedback` and `parse_feedback`: the feedback on one drill (`/treinos`), read leniently |
| `api/modules/panel/drills/question.py` | `drill_question` and `parse_drill_question`: one question for the answer drill |
| `api/modules/panel/drills/answer.py` | `ModelFeedback`, `ModelQuestion`: the drill answers of the model, read leniently (lists cut, verdict in any case, with or without accents) and checked before they leave |
| `api/modules/panel/prompts/drills.py` | The drills' prompts (new product text, not in `texts.py`), `DRILL_LIMITS_SEC` |
| `api/modules/panel/evaluation/run.py` | `evaluate`: one grading call through `ask_json` |
| `api/modules/panel/evaluation/answer.py` | `ModelEvaluation`: the legacy Portuguese keys the model answers with |
| `api/modules/panel/evaluation/build.py` | `to_evaluation`: clamps the grades, computes totals and the score, maps to the API fields |
| `api/modules/panel/evaluation/score.py` | The rubric constants, `clamp_grade`, `round2`, `as_number` |
| `api/infra/llm/json_answer.py` | `find_json`: the first JSON value in a model answer, tolerant to fences and prose; `model_object` (snake_case keys), `text_list`, `bounded`, `ModelText`, `ModelFlag`, `ModelIds`, `ModelMinute`, `rejected` (the log of a refused answer) |
| `api/infra/llm/ask.py` | `ask_json` and `ProductErrors`: the one way the modules ask for a JSON answer (study, coach and panel) |
| `api/infra/llm/protocol.py` | `LLMClient`: `stream(prompt)` and `complete(prompt)` |
| `api/infra/llm/openrouter.py` | `OpenRouterClient`: the real client (OpenRouter, OpenAI-compatible chat completions) |
| `api/infra/llm/fake.py` | `FakeLLM`: a scripted model for the tests; the suite never reaches the network |
| `api/infra/llm/factory.py` | `build_llm`: a client when there is a key, `None` otherwise |
| `api/infra/llm/errors.py` | `LLMError`, `LLMUnavailableError`, `LLMRateLimitedError` |
| `tests/golden/test_prompt_text.py` | Pins the prompt wording against the legacy page and against snapshots (`tests/golden/snapshots.py` lists every pinned prompt) |
| `tests/unit/test_score.py`, `tests/unit/test_json_answer.py`, `tests/unit/test_questions_answer.py`, `tests/unit/test_openrouter.py` | Unit tests of the scoring, the JSON reading, the questions and the client |
| `tests/integration/test_panel_routes.py` | The four routes against `FakeLLM` |
| `tests/integration/test_drill_routes.py` | The two drill routes against `FakeLLM`: shapes, the 25-word minimum, the answer drill's question |
| `tests/unit/test_coach_and_drill_parsing.py` | `parse_feedback`, `parse_drill_question`: verdict normalised, empty or unknown values refused |
| `tests/unit/test_model_answer_tolerance.py` | The lenient readers of the model answers, the rules they keep, and the log of a refusal |

## Routes

| Method and path | What it does | Answer | Errors (problem+json `kind`) |
|---|---|---|---|
| `POST /api/panel/plan-review` | The panel reads the lesson plan before the lesson | `text/plain`, streamed (`Cache-Control: no-store`) | 503 `panel-unavailable` or `panel-not-configured`; 429 `rate-limited`; mid-stream failure, see below |
| `POST /api/panel/questions` | Three questions about what the candidate said | `[{ who, question }]` | 503, 429, 502 `invalid-answer` |
| `POST /api/panel/evaluation` | The panel grades the lesson | `EvaluationDto` (camelCase) | 503, 429, 502 |
| `POST /api/panel/evaluation-prompt` | The grading request as text, for "Copiar pedido para outra IA" | `{ prompt }` | none: no model is called, so it works without a key |
| `POST /api/panel/drill-feedback` | The feedback on one drill (`intro`, `concept`, `closing`, `answer`) | `{ verdict, strengths, fixes, nextTry }` | 422 `transcript-too-short` (under 25 words) and `validation` (an `answer` drill without `question`, a transcript over 20 000 characters, a question over 500); 503, 429, 502 |
| `POST /api/panel/drill-question` | One question of the panel, for the answer drill | `{ who, question }` | 503, 429, 502 |

Every body is validated by Pydantic. A body that does not validate gets 422 `validation` (see
`docs/system/operations.md`, "Errors"). A blank `subject` or `theme` (after trimming) is refused the same way.

### Request bodies

`LessonContext` is the shared body. Fields in camelCase on the wire:

- `subject` (required, not blank), `themeLabel`, `theme` (required, not blank), `cut`;
- `plan`: `objectives`, `content`, `methodology`, `assessment`, `references` (all text, may be empty).

The other bodies add to it:

- `questions` (`QuestionsRequest`): `transcript`, the dictated text of the lesson.
- `evaluation` and `evaluation-prompt` (`EvaluationRequest`): `transcript`, `durationSec` (integer, default
  0, `0` means "not timed"), `metrics` (`words`, `wpm` optional, `fillers` as a list of `[word, count]`),
  and `questions`: a list of `{ who, question, answer }`.

The frontend builds these bodies in `web/src/modules/rehearsal/context.ts` (see `docs/system/frontend.md`).

## How it works

### Plan review (streamed)

1. The prompt is `RULES`, `BAREMA`, the lesson context and `PLAN_REVIEW_TASK` (a short review in plain
   text, at most 220 words, with three concrete corrections).
2. `start_review` reads the **first chunk before the response starts**. So a model that is down or rate
   limited still answers with its real status (503 or 429), not a 200 with the error inside the text. A
   model that answers nothing gives an empty body.
3. The remaining chunks are written as they arrive (`text/plain; charset=utf-8`).
4. If the model fails after the first chunk, the response cannot change its status any more. The
   module writes the marker `[[ERRO]]` followed by the error message inline, logs `panel.review_interrupted`,
   and ends the body. The frontend recognises the marker (see "Streaming marker" below).

### Questions

1. The prompt is `RULES`, the lesson context, `QUESTIONS_CONTEXT_HEADER`, **the last 30 000 characters**
   of the transcript and `QUESTIONS_TASK`.
2. `ask_json` asks the model up to **two** times (`ATTEMPTS = 2`), and only when the answer is not valid
   JSON; a model error (`LLMError`) is not retried. Each answer goes through
   `parse_questions`: the first JSON list in the text, each item read with the legacy keys `quem` (who)
   and `pergunta` (question). A missing `quem` becomes `Banca`; items with a blank question are dropped;
   at most three remain. An answer with no usable list counts as invalid.
3. If both answers are invalid, the route answers 502 `invalid-answer`.

### Evaluation

1. The prompt is `RULES`, `BAREMA`, `CALIBRATION` (what a real 2018 candidate scored, so the panel does
   not inflate grades), `LIMITS` (the panel hears only the automatic transcript and cannot see posture),
   the lesson context, the duration line, the word count and rate, the fillers, **the last 60 000
   characters** of the transcript, the questions with the candidate's answers, and `EVALUATION_FORMAT`.
2. The duration line reads `not timed` when `durationSec` is 0. At 20:00 or more it adds
   "ESTOUROU e foi interrompida" (the lesson overran and was stopped).
3. `ask_json` with `parse_evaluation` (up to two tries). The answer is valid when it has a JSON object
   with `pedagogica` and `especifica1` lists of grades. `especifica2` is optional.
4. `to_evaluation` maps it to `EvaluationDto`, computing everything the screen shows:
   - each grade is clamped to its range (pedagogical 0 to 1.5, specific 0 to 3.5) and rounded to two
     decimals; only the first five aspects of each examiner count;
   - `pedagogicalTotal` is the sum of the pedagogical grades;
   - `specificTotal` is the mean of the two examiners' totals; without a second examiner the first one
     stands in, as the legacy page did;
   - `score` = `pedagogicalTotal + specificTotal`, out of 25, rounded half up to two decimals;
   - `eliminated` is true when the model reports off-topic or the score is below 12.5;
   - `strengths` keeps five items, `improvements` six.
5. The model's Portuguese keys are mapped to the API fields: `fora_do_tema` → `offTopic`,
   `alerta_eliminacao` → `eliminationAlert`, `pedagogica` → `pedagogical`, `especifica1` → `specific1`,
   `especifica2` → `specific2`, `estrutura` → `structure` (`introduction`, `development`, `conclusion`),
   `tempo` → `time`, `quadro` → `board`, `arguicao` → `questioning`, `pontos_fortes` → `strengths`,
   `melhorias` → `improvements` (`problema` → `problem`, `como_corrigir` → `fix`), `proximo_ensaio` →
   `nextRehearsal`, `resumo` → `summary`. Each grade keeps its `aspecto` (`aspect`), `nota` (`grade`) and
   `comentario` (`comment`).

`nota` may arrive as a number or as text with a decimal comma (`"1,2"`); `as_number` reads both, and a
non-number becomes 0. A `null` text field becomes `""` (`ModelText`).

### Evaluation prompt (no model)

`POST /api/panel/evaluation-prompt` builds the same prompt as the evaluation and returns it as text. The
candidate copies it to another AI. No client is used, so it works without `OPENROUTER_API_KEY`.

## Scoring

| Constant | Value | Where |
|---|---|---|
| Pedagogical aspect, maximum | 1.5 each, 5 aspects (7.5) | `score.py` `PEDAGOGICAL_MAX` |
| Specific aspect, maximum | 3.5 each, 5 aspects per examiner (17.5 each) | `score.py` `SPECIFIC_MAX` |
| Final score | 25 maximum | `build.py` |
| Elimination | below 12.5, or off the theme | `score.py` `ELIMINATION_SCORE` |
| Aspects counted | the first 5 of each list | `score.py` `ASPECTS` |

The frontend keeps its own copies of the 25-point scale and of the 12.5 pass mark for the tone of the
result (`web/src/lib/scoring.ts`), and it reads the server's `score` as the source. The 2026 estimate
(score × 1.6, a 40-point scale) is shown by the frontend only (`web/src/modules/rehearsal/evaluation.ts`).

## Error mapping

Every failure of the panel is an `AppError` with product text in Portuguese (`api/modules/panel/calls/errors.py`):

| Situation | HTTP | `kind` | `detail` (pt-BR) |
|---|---|---|---|
| No `OPENROUTER_API_KEY` in development | 503 | `panel-not-configured` | A banca IA não está configurada: falta a chave OPENROUTER_API_KEY no arquivo .env. |
| Model unreachable, timeout, upstream error status, error event | 503 | `panel-unavailable` | Não foi possível falar com a banca IA agora. Tente de novo em instantes. |
| Provider answers 429 | 429 | `rate-limited` | Muitos pedidos seguidos. Espere um minuto e tente de novo. |
| Two invalid answers in a row | 502 | `invalid-answer` | A resposta veio num formato inesperado. Clique de novo. |
| Body does not validate | 422 | `validation` | Campos inválidos: ... |
| Drill transcript under 25 words | 422 | `transcript-too-short` | A transcrição precisa ter pelo menos 25 palavras. |

The title of the 503 errors is "Banca IA indisponível"; the 429 title is "Muitos pedidos"; the 502
title is "Resposta inesperada". The upstream message (for example `OpenRouter answered 502`) goes to
the log only, never to the candidate. `LLM_ERRORS.from_llm` maps `LLMRateLimitedError` to 429 and every other
`LLMError` to 503.

The frontend turns the `detail` into the message on screen. Its defaults for a body without `detail`
are in `web/src/api/client.ts` (`DEFAULT_DETAIL`).

### Streaming marker

The plan review is the only route whose status is already sent when a failure happens. The server then
writes `[[ERRO]]` and the message at the end of the text. `web/src/api/client.ts` (`requestStream`)
looks for the marker in the text it receives; when it finds it, it keeps the text before the marker,
cancels the reader and throws `ApiError(502, message)`. Changing the marker means changing both files
(`ERROR_MARK` in `api/modules/panel/review/stream.py` and `STREAM_ERROR_MARK` in the client) and the
tests `test_plan_review_error_after_the_first_chunk_is_marked_inline` and `web/tests/api/client.test.ts`.

### Drills (`/treinos`)

The drill is a short practice of one part of the lesson. `drill-feedback` takes `{ context, drill, transcript,
durationSec, question }`: `drill` is `intro` (3 min), `concept` (5 min), `closing` (3 min) or `answer` (2 min,
answering the panel's `question`, which is then required). The transcript needs at least 25 words (422, before
any model call). The prompt is `RULES`, `BAREMA`, the lesson context, the drill's title, the duration against
its limit and the transcript; the answer is `verdict` (`bom`, `quase` or `refazer`, read in any case and with or without accents), 1–3
`strengths`, 1–3 `fixes` (`{problem, how}`) and `nextTry`. The answer is read leniently (lists cut to their maximum,
a text where a list goes split into items, snake_case or camelCase keys; see `study.md`), then checked by
`ModelFeedback` and `DrillFeedbackDto`, whose texts are never empty. The duration line reads `não medida`
when `durationSec` is 0. `drill-question`
takes the lesson context and returns one `{who, question}` from the panel (`ModelQuestion`). Both retry once
on an invalid answer, then 502. The drills' prompts are not in `texts.py` (the golden tests pin that file to
the legacy page); they are pinned by `tests/golden/golden_prompts/drill_feedback_answer.txt` and `drill_question.txt`.

## The model client

- `OpenRouterClient` calls `https://openrouter.ai/api/v1/chat/completions` with one user message and the
  header `X-Title: Ensaio Prova Pratica`. The model is `LLM_MODEL`; when `LLM_PROVIDER` is set the
  payload carries `provider: { order: [LLM_PROVIDER], allow_fallbacks: true }`.
- Timeouts: 180 s for each read or write, 10 s to connect. A connection error becomes `LLMUnavailableError`.
  The model is not retried on errors: only an answer that is not valid JSON is asked again (`ATTEMPTS`).
- `stream` reads server-sent events: lines starting with `data:`, the `[DONE]` mark ends the stream, an
  event with an `error` object raises `LLMError` with the upstream message. `complete` reads one JSON
  answer.
- HTTP 429 → `LLMRateLimitedError`; any other status ≥ 400 → `LLMUnavailableError`.
- `build_llm` returns `None` without a key. `create_app` keeps it in `app.state.llm`; `get_llm` raises
  the 503 `panel-not-configured` error when it is `None`.
- `FakeLLM` takes a list of answers (consumed in order; an `LLMError` in the list is raised) or a function
  of the prompt, records every prompt it receives, and raises when it runs out of answers, so a test
  fails loudly. It is the only client the tests use.

## Rules and guarantees

- **The prompts are the legacy wording.** Every string literal of the prompt texts exists in
  `legacy/src/template.html`: `tests/golden/test_prompt_text.py::test_every_prompt_constant_is_a_literal_of_the_legacy_page`.
- **The full prompts match a reviewed snapshot**: `test_plan_review_prompt_snapshot`,
  `test_evaluation_prompt_snapshot_and_order`, and `tests/golden/golden_prompts/` (the files they compare).
- **The lesson context has no school-grade line.** `tests/golden/test_prompt_text.py::test_lesson_context_matches_the_legacy_ctx_without_series_line`
- **The transcript limits are the legacy ones**: `test_questions_prompt_keeps_only_the_last_30000_characters`,
  `test_evaluation_prompt_keeps_only_the_last_60000_characters`.
- **A timed-out lesson and an overrun are written differently to the model**: `test_evaluation_prompt_wording_for_timeless_and_overrun_lessons`.
- **The drills need 25 words and the answer drill its question**: `tests/integration/test_drill_routes.py::test_a_short_transcript_is_refused_before_any_model_call`, `::test_the_answer_drill_needs_the_panel_question`.
- **A drill verdict is `bom`, `quase` or `refazer`, in any case**: `tests/integration/test_drill_routes.py::test_the_verdict_is_read_in_any_case`.
- **A drill transcript over 20 000 characters is refused (422)**: `tests/integration/test_input_limits.py::test_a_drill_transcript_longer_than_20000_characters_is_refused`.
- **A refused model answer is logged with its rule, not its text**: `tests/unit/test_model_answer_tolerance.py::test_a_refused_answer_is_logged_with_its_rule_and_not_its_text`.
- **The score is computed on the server**: `tests/integration/test_panel_routes.py::test_evaluation_computes_the_score_on_the_server`,
  `tests/unit/test_score.py::test_average_of_the_two_examiners`, `::test_below_elimination_score_or_off_topic_is_eliminated`,
  `::test_perfect_lesson_scores_25`.
- **Grades are clamped to their range**: `tests/unit/test_score.py::test_grades_are_clamped_and_comma_decimals_are_read`.
- **Only the first five aspects count; a missing second examiner uses the first**: `::test_only_first_five_aspects_count`, `::test_missing_second_examiner_uses_the_first_one`.
- **One retry on invalid JSON, then 502**: `tests/integration/test_panel_routes.py::test_questions_retry_once_on_invalid_json_then_succeed`, `::test_questions_invalid_twice_is_502`.
- **A model that is down answers its real status**: `::test_plan_review_reports_an_unavailable_model_with_its_real_status`, `::test_plan_review_rate_limited_is_429`.
- **Without a key the model routes answer 503 in Portuguese, and the evaluation prompt still works**:
  `::test_without_a_key_the_model_endpoints_answer_503_in_portuguese`, `::test_evaluation_prompt_endpoint_needs_no_model`.
- **Production refuses a missing, short or example key** (settings, see `docs/system/operations.md`): `tests/unit/test_settings.py::test_production_refuses_missing_key`.
- **The client always has a timeout and reads the stream's error events**: `tests/unit/test_openrouter.py::test_stream_error_event_raises_with_the_upstream_message`, `::test_stream_network_failure_is_unavailable`.
- **The suite never calls the network**: every test uses `FakeLLM` or the mocked HTTP transport of `tests/unit/test_openrouter.py`.

## Settings

| Variable | Field | Default | Meaning |
|---|---|---|---|
| `OPENROUTER_API_KEY` | `openrouter_api_key` | none | Key of OpenRouter. Without it the model routes answer 503. Required and ≥ 32 characters in production. |
| `LLM_MODEL` | `llm_model` | `deepseek/deepseek-v4-flash` | The OpenRouter model id of the panel |
| `LLM_PROVIDER` | `llm_provider` | `deepinfra` | Preferred provider; empty lets OpenRouter choose |

The full list of variables is in `docs/system/operations.md`.

## Points of attention

- **The model answers in the legacy Portuguese keys**, and the module maps them. Changing a key in the
  prompt format (`EVALUATION_FORMAT`) without changing `ModelEvaluation` breaks the grading silently: the
  missing list makes `parse_evaluation` return `None` and the retry then gives 502.
- **The model may still be wrong.** The score is computed from the grades the model gives; the server
  guarantees ranges and arithmetic, not the judgement. `LIMITS` tells the model what it cannot see
  (posture, voice, the board), and the grading comment says the posture grade is an estimate.
- **The calibration figures are prose.** `CALIBRATION` repeats the 2018 numbers (3,966 candidates,
  median 21.3). They appear in `catalog` as statistics too; keep them in step by hand.
- **The plan review does not grade.** It streams a review; only the grading call produces a score.
- **The status of the plan review is decided by the first chunk.** A test that expects a 503 must make the
  model fail before any text arrives; a failure later shows as a 200 with `[[ERRO]]` inside the body.
- **The panel is stateless.** Each call carries everything it needs; the candidate's drafts and history
  live in the browser (see `docs/system/frontend.md`).
