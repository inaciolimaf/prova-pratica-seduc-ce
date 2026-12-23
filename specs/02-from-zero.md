# 02 — Training from zero

The user may know nothing: neither the content of the drawn theme nor how a lesson is built and given.
This spec adds four features plus a starting path. Everything from `specs/01-architecture.md` still holds
(standard, language rule, no login, no série field). Product text is Brazilian Portuguese.

## Shared: topics, references, cache

**Topic key.** A topic is `{subject, kind, index}` where `kind` is `t2018` or `p2026` and `index` is the
0-based position in `data/themes-and-syllabus.json`. The API validates it against the catalog (404 in
Portuguese if it does not exist). In URLs: `/api/topics/{subject}/{kind}/{index}/...` (subject URL-encoded).

**Curated references.** `data/references.json` holds real references (`common` + per `subjects`), written by
hand. Prompts list the allowed ids with their citations; the model answers with ids only; the API drops any
id that is not allowed for that subject and resolves ids to `{id, citation}`. A generated item never contains
a reference the file does not have. Loaded at startup by the `catalog` module (new public function), path in
settings (`REFERENCES_PATH`, default `data/references.json`). `GET /api/subjects/{subject}/references` →
`[{id, citation}]` (common + subject).

**Generated-content cache** (`api/infra/cache`): a file store, one JSON file per item under
`CONTENT_CACHE_PATH` (default `var/content-cache`, gitignored; a named volume in both compose files). Keys
are `<feature>/<sha1 of subject|kind|index|prompt_version>.json`. Writes are atomic (temp file + rename). An
`asyncio.Lock` per key ensures two simultaneous requests generate once. Each feature has a
`PROMPT_VERSION` constant; changing a prompt changes the key, so old answers are simply not found.

## 1. Study the topic (`study` module)

- `GET /api/topics/{subject}/{kind}/{index}/study` → the cached guide or **404 `not-generated`**.
- `POST` same path → generates (or returns the cached one) and answers the guide. The UI calls GET first,
  then offers "Gerar explicação" only when 404, so a user never pays twice for the same topic.
- Guide shape: `{ topic: {subject, kind, index, text}, essentials: [str] (3–6 short paragraphs, plain words
  for a beginner), keyConcepts: [{term, meaning}] (4–8), everydayExample: str (cotidiano ou Ceará),
  commonMistakes: [str] (3–5), likelyQuestions: [{question, answer}] (exactly 3), references: [{id,
  citation}] (1–3, curated), generatedAt }`.
- Prompt in Portuguese: a beginner who must teach this theme in 20 minutes to the CEV/UECE panel in 48 hours;
  English/Spanish subjects get the guide in Portuguese with key terms in the target language. JSON only;
  tolerant parsing and one retry like the panel; validation (counts above) or 502.

## 2. Model lesson (`study` module, second feature)

- `GET`/`POST /api/topics/{subject}/{kind}/{index}/model-lesson`, same cache and 404 rule.
- Shape: `{ topic, cut: str, plan: {objectives, content, methodology, assessment, references (text built
  from the resolved curated citations)}, script: [{fromMin, toMin, phase ("abertura" | "introdução" |
  "desenvolvimento" | "atividade" | "síntese"), say: str, board: str}] covering 0–20 without gaps or
  overlaps (validated), board: {left, center, right} (what the board looks like at the end), whyItWorks:
  [str] (2–4, which rubric items each choice hits) }`.
- The UI offers "Usar este plano no simulado" (copies cut and plan into the rehearsal state).

## 3. Plan wizard (`coach` module)

- `POST /api/coach/plan-step` body `{ context: LessonContext, step, notes }` where `step` is one of `cut`,
  `objectives`, `content`, `methodology`, `assessment`, `references` and `notes` is what the user already
  wrote for that step (may be empty) → `{ suggestion: str, tips: [str] (2–3, why), options: [str] (0–3
  alternatives) }`. For `references`, `suggestion` is built only from curated citations.
- Prompt: a patient coach for a beginner, short sentences; objectives with observable verbs; everything
  must fit 20 minutes and the drawn theme. Plain text values. 503/429/502 like the panel.
- UI: in the plan step of `/simulado`, a "Montar com ajuda" mode — one question per step with a short
  explanation of what that field is (static text), the user's own answer box, a "Pedir sugestão" button,
  "Usar sugestão" / edit, Next/Back; the result fills the same plan fields as the free form. The free form
  stays available.

## 4. Drills (`panel` module, new endpoint)

- `POST /api/panel/drill-feedback` body `{ context: LessonContext, drill, transcript, durationSec }` with
  `drill` one of `intro` (3 min), `concept` (5 min), `closing` (3 min), `answer` (answer one panel question,
  2 min; body also has `question`) → `{ verdict: "bom" | "quase" | "refazer", strengths: [str] (1–3),
  fixes: [{problem, how}] (1–3, with a ready sentence), nextTry: str }`.
- Minimum transcript 25 words (422 in Portuguese). Prompt reuses RULES and the relevant rubric items.
- For `answer`, `POST /api/panel/drill-question` body `LessonContext` → `{ who, question }` (one question).
- UI: route `/treinos`: pick a drill, the topic comes from the rehearsal state (or draw one), countdown of
  the drill length with the same dictation adapter and typing fallback, auto-stop at the end, feedback card,
  "Tentar de novo". Last result per drill kept in localStorage.

## 5. Starting path (frontend only)

- Route `/comecar` ("Primeiros passos"), first tab in the header. Ordered steps with a check each (kept in
  localStorage): 1 Entenda a prova (link to the guide), 2 Escolha sua disciplina e um tema, 3 Estude o tema,
  4 Veja uma aula modelo, 5 Monte seu plano com ajuda, 6 Treine em pedaços, 7 Dê a aula completa.
- Static lessons on that page, short and practical, for someone who never taught: what a lesson plan is
  (each field with one example), observable verbs (identificar, explicar, comparar, resolver, classificar),
  how to split the board into three areas, voice/posture/eye contact, how to use the 20 minutes, how to answer
  the panel. No AI here.
- On `/temas`, each topic gets "Estudar" and "Aula modelo" next to "Ensaiar"; route
  `/temas/$subject/$kind/$index` shows tabs Estudo | Aula modelo with the 404 → "Gerar" flow, loading state
  ("A IA está preparando… leva até 1 minuto"), errors in Portuguese, and "Ensaiar este tema".

## Guarantees

Tests with the FakeLLM for every endpoint (shapes, validation, curated references only, script coverage
0–20, cache hit makes no model call, concurrent requests generate once), golden prompt texts, mutation on
the new parsing/validation code, screen tests for every new screen and the wizard, e2e smoke for the new
routes with axe and 390 px.
