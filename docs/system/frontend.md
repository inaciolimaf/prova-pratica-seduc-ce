# Frontend

The web app is the whole product the candidate sees: six tabs (the starting path, how it works, themes, the
rehearsal, the drills, the history), in pt-BR, with the look of the legacy page. Spec of the training
features: `specs/02-from-zero.md`. It is a Vite + React 19 + TypeScript strict single page
app with Tailwind v4, TanStack Router (one lazy chunk per screen) and TanStack Query (only for the
catalog). It has no login and no database: the candidate's drafts and history live in this browser's
`localStorage`. Spec: `specs/01-architecture.md`, section "Frontend".

## Where it is

| File | Role |
|---|---|
| `web/src/main.tsx` | Mounts the app: a `QueryClient` (30 s stale time, one retry), the router, the fonts and `styles.css` |
| `web/src/router.tsx` | The route paths (`ROUTE_PATHS`), `createAppRouter` (also used by the tests) |
| `web/src/routes/*.tsx` | One file per screen, exporting `Screen`; `root.tsx` is the layout (`Shell`) |
| `web/src/modules/shell/` | Header, tabs, route error and not-found screens |
| `web/src/modules/guide/` | "Como funciona": the rules of the exam, the roteiro, the plan, the barema, the 2018 statistics |
| `web/src/modules/themes/` | "Temas": subject picker, the 2018 themes and the 2026 syllabus, "Ensaiar" |
| `web/src/modules/rehearsal/` | "Simulado": the five-step rehearsal and its hook |
| `web/src/modules/history/` | "Histórico": the saved rehearsals of this browser |
| `web/src/modules/start/` | "Primeiros passos": the seven-step path with checks, and the static mini-lessons |
| `web/src/modules/topics/` | The topic page (`/temas/$subject/$kind/$index`): the study guide and the model lesson, generated on demand |
| `web/src/modules/drills/` | "Treinos": one part of the lesson at a time, with the clock, dictation and the panel's feedback |
| `web/src/api/` | The HTTP client, the typed calls and the generated types (`types.ts`); `training.ts` holds the training calls (study, model lesson, plan coach, references, drills); the types come from `models.ts` |
| `web/src/components/` | Shared pieces: `States.tsx` (loading, empty, error, `QueryView`), `ui/` (Button, Card, Table, fields, Note) |
| `web/src/lib/` | Browser adapters and pure helpers: storage, store, handoff, speech, voice, sound, download, scoring, formatting, fonts, screen |
| `web/src/styles.css` | Design tokens (light and dark), fonts, the `dark` variant |
| `web/tests/` | Vitest + Testing Library suites (see "Tests") |
| `web/e2e/` | Playwright: flows, the routes smoke test, the 390 px check (see "Tests") |
| `web/eslint.config.js`, `web/.prettierrc.json`, `web/tsconfig.json`, `web/vite.config.ts` | The lint, format, type and build settings |

## Routes

| Path | Screen (`routes/`) | Module | Tab title (document title) |
|---|---|---|---|
| `/comecar` | `web/src/routes/start.tsx` | `modules/start` (`StartScreen`) | Primeiros passos |
| `/` | `web/src/routes/guide.tsx` | `modules/guide` (`GuideScreen`) | Como funciona |
| `/temas` | `web/src/routes/themes.tsx` | `modules/themes` (`ThemesScreen`) | Temas por disciplina |
| `/temas/$subject/$kind/$index` | `web/src/routes/topic.tsx` | `modules/topics` (`TopicScreen`) | Estudo do tema (not a tab; `?view=estudo` or `?view=aula`) |
| `/simulado` | `web/src/routes/rehearsal.tsx` | `modules/rehearsal` (`RehearsalScreen`) | Simulado |
| `/treinos` | `web/src/routes/drills.tsx` | `modules/drills` (`DrillsScreen`) | Treinos de fala |
| `/historico` | `web/src/routes/history.tsx` | `modules/history` (`HistoryScreen`) | Seus ensaios |

The header tabs are `TABS` in `shell/Shell.tsx` (six, in that order); the row wraps on a narrow screen. The router
(`web/src/router.tsx`) lists the concrete URLs in `ROUTE_PATHS` for the browser tests; the topic screen has a sample
URL (`/temas/Língua%20Portuguesa/t2018/0`) and no tab.

`web/src/routes/root.tsx` is the root route: it renders `Shell` and `NotFound` for unknown paths
(`notFoundMode: "root"`). The router's `defaultErrorComponent` is `RouteError` (the product's error
screen with "try again"), and `defaultPendingComponent` is `Loading`. `defaultPreload: "intent"` loads a
screen's chunk when the link is hovered or focused. The tab titles come from `TABS` in `shell/Shell.tsx`;
the header marks the active tab and moves the focus to the screen on each route change.

## Modules

Each module has an `index.ts` that exports its screen, and other code imports a module only through it
(see the import rule under "Rules and guarantees").

### `guide`
`GuideScreen` composes `Intro.tsx` (the facts of the exam), `Practice.tsx` (rules, roteiro, tips, the plan
section, sources), `Barema.tsx` (the rubric in the edital's words) and `Stats.tsx` (the 2018 statistics,
read with `useQuery` from `/api/stats-2018`). Static copy, except the statistics.

### `themes`
`ThemesScreen` keeps the chosen subject in `localStorage` (through `loadState`/`saveState`), reads the
subjects from `/api/subjects` with `useQuery`, and renders `ThemeList`: the ten 2018 themes (numbered) and
the 2026 syllabus, each with "Estudar" and "Aula modelo" (links to the topic page, `?view=estudo` or `?view=aula`)
and "Ensaiar". `useRehearse` saves the subject, the theme label and the
theme text into the stored state, then navigates to `/simulado`. AEE has no 2018 list: the screen says so.

### `start`
`StartScreen` (`/comecar`, the first tab): seven steps in order (`steps.ts`, `STARTING_STEPS`), each with a checkbox
saved in `startingDone` (`setStepDone` keeps the order of the steps; `nextStep` names the next one). Every step
links to its screen. Below the steps, the static mini-lessons of `lessons.ts` (the plan, the observable verbs, the
board in three areas, voice and posture, the 20 minutes, how to answer the panel). No model call.

### `topics`
`TopicScreen` (`/temas/$subject/$kind/$index`) reads the topic from the URL (`parseTopicKey`: a kind `t2018` or
`p2026` and a whole-number index; `topicTextOf` finds the text in the catalogue, else "Tema não encontrado"). Two
tabs, "Estudo" and "Aula modelo", are links that set `?view=`, validated by the route (`validateSearch` in
`web/src/router.tsx`). The screen reads the route params with `getRouteApi`, not `useParams({ from })`.

Each tab is `Generated` (`Generated.tsx`), fed by `useGenerated` (`useGenerated.ts`): the cached text is read first
(`GET`), and a 404 whose kind is `not-generated` (`isNotGenerated`, the `kind` that `ApiError` keeps) is read as
"not generated yet": the screen then offers "Gerar explicação" or "Gerar aula modelo". While the model works it
says "A IA está preparando… leva até 1 minuto"; a failure is the Portuguese `detail` with "Tentar de novo". A
generated text goes into the query cache. `StudyView.tsx` shows the study guide (essentials, key concepts as a
definition list, the everyday example, common mistakes, likely questions with the answer behind a `<details>`,
references); `LessonView.tsx` shows the cut, the plan, the minute-by-minute script as a list with the phase, the
board in three areas, and why it works. "Usar este plano no simulado" and "Ensaiar este tema" hand the theme over
with `sendToRehearsal` (`lib/handoff.ts`) and go to `/simulado`.

### `rehearsal`
The simulado is a single screen with five steps, rendered in order by `RehearsalScreen`:

1. `ThemeStep`: subject, draw of a 2018 theme or of a 2026 topic (`draw.ts`, which takes an injected
   `random` for the tests), or a typed theme; the candidate's cut (`recorte`).
2. `PlanStep`: the five plan fields; "Revisar o plano com a banca" streams the panel's plan review (`usePlanReview`);
   "Baixar plano (.doc, Verdana 9)" saves the plan as a `.doc` (`download.ts`). Two modes above the fields:
   "Escrever livremente" (the fields) and "Montar com ajuda" (`PlanWizard.tsx`): one question at a time (`WIZARD_STEPS`
   in `wizardSteps.ts`: the cut, objectives, content, methodology, assessment, references), each with a short
   explanation and an example. The answer box is the plan field itself, so both modes show the same text.
   "Pedir sugestão" posts `/api/coach/plan-step` (`WizardSuggestion.tsx`) with what is written in the box as
   `notes`; "Usar sugestão" and "Usar esta" fill the field. The references question lists
   `GET /api/subjects/{subject}/references` (`WizardReferences.tsx`) and "Adicionar" appends a citation on its own line.
3. `LessonStep`: the lesson with the 20-minute clock (`useLessonTimer`), the dictation (`useDictation`),
   the transcript field, the optional 15-minute beep, and the end of the lesson with its duration.
4. `QuestionsStep`: after the lesson, the three panel questions (`/api/panel/questions`), read aloud with
   `speak` (`voice.ts`), each with its own dictation target and a 5-minute countdown (`useCountdown`).
5. `ResultStep`: the evaluation (`/api/panel/evaluation`), its score, the details (`ResultScore`,
   `ResultDetails`, `AspectList`, `ResultView`), the "Copiar pedido para outra IA" button
   (`/api/panel/evaluation-prompt`), and the history entry (`historyEntry`).

Shared state lives in `useRehearsalSession` (`useRehearsalSession.ts`): it holds the stored state, the
lesson timer, the dictation and the questioning countdown, and every step reads and changes state through
that one object. The state is saved to `localStorage` on each change (an effect on `state`).

Files: `context.ts` (builds the request bodies: `lessonContext`, `questionsRequest`, `evaluationRequest`,
and the transcript limits), `metrics.ts` (words, words per minute, fillers), `transcript.ts` (run
separators and stamps), `timer.ts` (clock text and constants), `evaluation.ts` (the summary the screen
shows and the history line), `draw.ts`, `StepFrame.tsx` (the common frame of each step). `index.ts` exports the dictation, the countdown, `draw`, `formatClock` and
`lessonContext` for the drills (the other modules import nothing from inside this one).

### `drills`
`DrillsScreen` (`/treinos`): the four drills of `DRILLS` (`drills.ts`: intro 3 min, concept 5, closing 3, answer 2),
the last result of each (kept in `drillResults`), and the topic: the saved rehearsal's theme, or "Sortear um tema"
(`drawableTopics`, the 2018 themes and the 2026 syllabus). `DrillWorkspace` (keyed by drill and topic, so a change
starts clean) runs `useDrillSession`: the clock (`useCountdown`), the dictation (`useDictation`, with the typing
fallback: the transcript is always editable and a notice says when the browser has no dictation), the stop at the end
(the microphone stops with the clock, the status says "Tempo esgotado"), the question of the "answer" drill
(`POST /api/panel/drill-question`, asked before the feedback), and "Receber retorno" (`POST /api/panel/drill-feedback`
with the context, the drill, the transcript and the spoken seconds). `FeedbackCard.tsx` shows the verdict (Bom,
Quase, Refazer), the strengths, the fixes with their ready sentence, the next try, and "Tentar de novo".

### `history`
`HistoryScreen` lists `history` from the stored state, newest first. Each entry is a `HistoryEntry`
(`when`, `subject`, `theme`, `score`, `pedagogical`, `specific`, `focus`). The list is capped at 50
entries (`MAX_HISTORY`).

### `shell`
`Shell` (header, tabs, `<Outlet/>`), `Errors.tsx` (`RouteError`, `NotFound`).

Shared by the modules: `components/States.tsx` (`Loading`, `Empty`, `ErrorView`, `QueryView`) and `components/ui/`.
Live regions are used sparingly: the end of a drill (`role="status"`), the suggestion when it arrives, the plan review.

## Browser adapters (`web/src/lib/`)

These are the only places that touch browser APIs today, so the tests can replace them. No lint rule enforces
that; it is a convention checked by review.

| File | What it wraps | Behaviour |
|---|---|---|
| `web/src/lib/handoff.ts` | the rehearsal's saved state | `sendToRehearsal(patch)`: writes the theme, the cut and the plan a page hands to `/simulado`, keeping the rest of the copy. |
| `web/src/lib/speech.ts` | Web Speech API (`SpeechRecognition` or `webkitSpeechRecognition`) | `createDictation` returns `null` where the API is missing (Firefox, most phones); continuous, with interim results; restarts itself when the browser ends a silent session while the candidate still listens; maps the errors `not-allowed` and `service-not-allowed` to `denied`, `language-not-supported` to `unavailable`, others to `failed`; `no-speech` and `aborted` are ignored. When the browser reports `language-not-supported` for a language other than `FALLBACK_LANGUAGE` (`pt-BR`), it retries once in `pt-BR`; a `start()` that arrives while the previous session is still ending waits for `onend` (Chrome throws otherwise).  `languageFor(subject)`: `Língua Inglesa` → `en-US`, `Língua Espanhola` → `es-ES`, everything else `pt-BR`. |
| `web/src/lib/voice.ts` | `speechSynthesis` | `speak(text, language)` cancels the previous utterance and reads the new one; silent when the API is missing. |
| `web/src/lib/sound.ts` | `AudioContext` | `beep(frequency, durationMs)`: a short tone for the 15-minute warning; silent when audio is not available. `unlockAudio()` creates and resumes the context inside the click that starts the lesson, because Safari and iOS keep a context created later suspended. |
| `web/src/lib/download.ts` | Blob and a temporary link | `buildPlanHtml` writes the plan as HTML that Word opens as `.doc` (Verdana 9, the sections of the CEV/UECE model, no school-grade line); `downloadPlan` saves it as `plano-de-aula.doc`. |
| `web/src/lib/storage.ts` | `localStorage` | `createStorage`: `read(key, version, parse)`, `write`, `remove`. Values are stored as `{ version, data }`. A value that is not JSON, has another version or fails `parse` is treated as absent; quota and private-mode errors are swallowed. |
| `web/src/lib/store.ts` | the rehearsal's own data | The stored state (schema below), `loadState`, `saveState`, `parseState`, `freshState`. |
| `web/src/lib/scoring.ts` | constants | `FULL_SCORE` 25, `PASS_SCORE` 12.5, `TARGET_SCORE` 21.3 (the 2018 median), `scoreTone`. |
| `web/src/lib/formatting.ts` | number and date text | `formatNumber`, `formatPercent`, `formatDateTime`: the only place that calls `toLocaleString`. |
| `web/src/lib/fonts.ts` | `@fontsource` packages | Imports the typefaces (see "Visual identity"). |
| `web/src/lib/screen.ts` | TanStack Router | `screen(id, component)`: the lazy route each `routes/*.tsx` file exports. |

## localStorage schema

One key holds everything the candidate typed or saved:

- **Key:** `ensaio-seduc-ce`; **version:** `1` (`STORE_KEY`, `STORE_VERSION` in `store.ts`).
- **Envelope:** `{ "version": 1, "data": <RehearsalState> }`.
- **`RehearsalState`:** `subject` (string), `themeLabel`, `theme`, `cut` (strings), `plan` (the five plan
  strings), `transcript` (string), `questions` (`[{ who, question, answer }]`), `showTimer` and `beep15`
  (booleans), `durationSec` (number or `null`), `history` (`HistoryEntry[]`, at most 50), `lastEvaluation`
  (the last evaluation or `null`), `startingDone` (the checked steps of "Primeiros passos": ids of `STARTING_STEP_IDS`,
  in their order) and `drillResults` (per drill: `{ when, verdict, nextTry, durationSec }`, the last one).
- **Version 1 stays.** `startingDone` and `drillResults` were added without a version change, so a copy saved before
  them still loads (`web/tests/modules/start.test.tsx`, "uma cópia antiga, sem os campos novos"). Those two fields
  are read leniently: an unknown step id is dropped and a wrong drill result is skipped, the others are kept. A new
  field that is required must bump `STORE_VERSION` and bring its own migration.
- **`HistoryEntry`:** `when` (ISO date), `subject`, `theme` (cut to 140 characters), `score`, `pedagogical`,
  `specific` (numbers, two decimals), `focus` (the panel's next-rehearsal text, cut to 240 characters).
- **Reading:** `parseState` checks every field of version 1. One wrong field makes the whole copy invalid and the screen
  starts from `freshState()` (subject `Língua Portuguesa`, everything else empty).
- **Writing:** the rehearsal writes the whole object on each state change; the themes screen writes the
  same object when the subject changes or a theme is sent to "Simulado".

The legacy page used the key `ensaio-seduc-ce-v1`. The new app does not read it, so the data saved in
that old copy is not imported (see "Points of attention").

## Constants of the rehearsal

| Constant | Value | Where |
|---|---|---|
| Lesson limit | 20:00 (1200 s) | `timer.ts` `LESSON_LIMIT_SEC` |
| Beep | 15:00 (900 s), only if the candidate asked for it | `timer.ts` `BEEP_AT_SEC` |
| Questions limit | 5:00 (300 s) | `timer.ts` `QUESTIONS_LIMIT_SEC` |
| A stamp `[mm:ss]` in the transcript | when 25 s passed since the last one | `transcript.ts` `STAMP_EVERY_SEC` |
| Separator between rehearsals in the transcript | `--- novo ensaio ---` | `transcript.ts` `RUN_SEPARATOR` |
| Words per minute measured | only when the duration is over 30 s | `metrics.ts` |
| Fillers counted | `né`, `tipo`, `então`, `aí`, `assim`, `tá`, `ok`, `beleza`, `entendeu`, `sabe`, `hum`, `éé`, `ahn` | `metrics.ts` `FILLERS` |
| Questions are asked after at least 200 characters of transcript | 200 | `context.ts` `MIN_TRANSCRIPT_FOR_QUESTIONS` |
| Evaluation needs at least 120 words | 120 | `context.ts` `MIN_WORDS_TO_EVALUATE` |
| Panel reads at most 30 000 / 60 000 characters | the end of the transcript | `context.ts` (matches the backend) |
| 2026 estimate | score × 1.6 (a 40-point scale) | `evaluation.ts` `SCALE_2026` |

## API client (`web/src/api/`)

- `client.ts`: `requestJson` (JSON in and out; a non-2xx answer throws `ApiError` with the status, the problem's
  `detail` and its `kind`, the problem's `type` when it is not `about:blank`, e.g. `not-generated`), `requestStream` (reads the text stream and calls `onText` with the whole text so far),
  `errorMessage` (the message shown to the candidate: the API's `detail`, else a default for 429, 502 and 503,
  else a generic text, else "Não foi possível falar com o servidor" for a network failure).
- `panel.ts`: `requestPlanReview` (streamed), `requestQuestions`, `requestEvaluation`,
  `requestEvaluationPrompt`.
- `catalog.ts`: `fetchSubjects`, `fetchStats2018` and their TanStack Query keys (`subjectsKey`, `stats2018Key`).
- `training.ts`: the calls of `specs/02-from-zero.md`: the topic study and model lesson (`fetchStudy`/`generateStudy`,
  `fetchModelLesson`/`generateModelLesson`, key `TopicKey`), the plan coach (`requestPlanStep`), the curated references
  (`fetchSubjectReferences`) and the drills (`requestDrillFeedback`, `requestDrillQuestion`). `NOT_GENERATED` is the
  kind `not-generated`. The types are the generated ones, re-exported by `models.ts` (`StudyGuide`, `ModelLesson`,
  `DrillFeedback`, `PlanStepSuggestion`...).
- `models.ts`: names for the API's shapes, read from the generated `types.ts` (`Subject`, `LessonContext`,
  `EvaluationRequest`, `Evaluation`, `ProblemDetails`...). The app imports from here, not from `types.ts`.
- `types.ts`: **generated** by `make web-types` (`openapi-typescript` over `openapi.json`). It is committed,
  it is out of lint, and `make types-check` (in CI) fails when it is out of date.

The browser calls the API with relative paths (`/api/...`, `/health`). In development Vite proxies them to
`API_URL` (default `http://localhost:8771`); in production Caddy does (see `docs/system/operations.md`).

## Visual identity

The look is the legacy one: dark by default, with a light variant. `styles.css` defines the tokens
(`--bg`, `--board`, `--ink`, `--muted`, `--line`, `--marker`, `--red`, `--green`, `--amber`, `--focus`...) for both themes, selected by
`prefers-color-scheme` or by `data-theme="dark"` on `:root`, and the Tailwind `dark` variant
(`@custom-variant dark`). Typefaces, all from `@fontsource`:

- Bricolage Grotesque (variable) for headings (`--font-display`);
- Atkinson Hyperlegible (400, 700, italic) for text (`--font-body`);
- Kalam (400, 700) for the drawn board (`--font-hand`);
- JetBrains Mono (variable) for numbers (`--font-mono`).

Components use the tokens, never fixed colours. The tokens are the Tailwind classes of the
`@theme inline` block: `bg-board`, `text-ink`, `text-muted`, `border-line`, `bg-marker`, `text-red`, `bg-green-soft`...
Each token is declared once in `styles.css` as `light-dark(light, dark)`; `color-scheme` (the system, or `data-theme`)
picks the value. `web/tests/styles/contrast.test.ts` checks the text pairs (4.5:1) and the control edges and focus (3:1)
in both themes.

## Tests

- **Unit and component (Vitest, jsdom):** 31 files under `web/tests/` (`lib/`, `rehearsal/`, `modules/`, `start/`, `topics/`, `drills/`,
  `api/`, `router.test.ts`). `web/tests/helpers/screen.tsx` (`renderScreen`) renders a screen through the real
  `createAppRouter` with an in-memory history; `web/tests/helpers/api.ts` (`fakeApi`) answers the API calls. The
  speech tests run against a fake recogniser; `voice.ts` and `sound.ts` have no test file. `vite.config.ts` runs them in threads, with
  coverage floors of 60% (lines, statements, functions, branches) over `src/`, excluding `web/src/api/types.ts`,
  `main.tsx` and `.d.ts` files.
- **E2E (Playwright):** `web/e2e/`. `routes.spec.ts` checks that every route of the router answers, in both themes, and runs axe on it (serious and critical failures fail); `mobile.spec.ts`
  checks that no screen scrolls sideways at 390 × 844; `flows/plan.spec.ts` drives the plan flow; `flows/topic.spec.ts` opens a topic and generates its study guide (the API is
  mocked with `page.route`; the `not-generated` answer comes from `api-mock.ts`). The API is mocked
  per test with `page.route` (`e2e/api-mock.ts`), so the browser tests need no backend and no model. The
  Playwright config builds and serves the app on port 4173; `make e2e` also starts the real API on 8773 and
  waits for `/health`.

Guarantees with the test that checks each one:

- **The lesson ends by itself at 20 minutes, with the alarm.** `web/tests/rehearsal/hooks.test.tsx` ("termina sozinho aos 20 minutos, com alarme").
- **The lesson clock is hidden by default, as in the exam.** `web/tests/rehearsal/timer.test.ts` ("durante a aula sem o cronômetro: escondido, como na prova").
- **Stored data with another version or corrupt JSON is ignored, not thrown.** `web/tests/lib/storage.test.ts` ("ignora outra versão", "ignora JSON corrompido sem lançar erro").
- **Stored data with a wrong field is refused as a whole.** `web/tests/lib/storage.test.ts` ("ignora um dado que o validador recusa") and `web/tests/lib/store.test.ts`.
- **Without the browser's speech API there is no dictation, and nothing breaks.** `web/tests/lib/speech.test.ts` ("sem a API do navegador: não há ditado").
- **The plan `.doc` has no school-grade line.** `web/tests/lib/download.test.ts` ("não tem linha de série ou ano").
- **The guide and the rehearsal show no série field.** `web/tests/modules/guide.test.tsx`, `web/tests/modules/rehearsal.test.tsx` ("não há campo de série nem de foto do quadro").
- **Errors from the API reach the candidate as the Portuguese `detail`.** `web/tests/api/client.test.ts` ("usa o detalhe que a API mandou").
- **A stream that fails after its first text is an error with the message, not a success.** `web/tests/api/client.test.ts` ("marcador [[ERRO]] no meio do stream vira erro com a mensagem").
- **The evaluation shows the server's score and totals, without recalculating them.** `web/tests/rehearsal/evaluation.test.ts` ("mostra a nota e os totais que o servidor mandou, sem recalcular").
- **Each grade stays inside its aspect's range, with two decimals.** `web/tests/rehearsal/evaluation.test.ts` ("cada nota fica dentro da faixa do aspecto e tem duas casas").
- **Every screen fits 390 px wide.** `web/e2e/mobile.spec.ts`.
- **A topic not generated yet is offered, not fetched again.** The 404 with the kind `not-generated` becomes "Gerar
  explicação" (`web/tests/modules/topics.test.tsx`, "sem explicação gerada: oferece gerar, gera e mostra o guia").
  An error from the model is shown with its Portuguese `detail` (`web/tests/modules/topics.test.tsx`, "falha ao gerar").
- **A generated guide is read from the cache, never generated twice.** `web/tests/modules/topics.test.tsx`, "guia já
  gerado abre direto, sem gerar de novo".
- **The plan wizard fills the same fields as the free form.** `web/tests/modules/wizard.test.tsx`, "pede sugestão,
  usa a sugestão e preenche o recorte" and "a resposta escrita vai como 'notas' e uma opção preenche o objetivo".
- **The drill clock stops by itself at the end, and the feedback is kept.** `web/tests/modules/drills.test.tsx`,
  "o relógio para sozinho ao fim do treino, e o retorno é mostrado e guardado".
- **A short answer to a drill is refused with the server's message.** `web/tests/modules/drills.test.tsx`, "a banca
  recusa uma fala curta (422)".
- **A copy saved before the training fields still loads.** `web/tests/lib/store.test.ts`, "migração: cópia da versão 1
  sem os campos novos", and `web/tests/modules/start.test.tsx`, "uma cópia antiga, sem os campos novos".
- **The starting path keeps its checks in this browser.** `web/tests/modules/start.test.tsx`, "marcar um passo fica
  salvo neste navegador e muda o próximo".
- **The series field stays out of the plan wizard and the drills.** `web/tests/modules/rehearsal.test.tsx`, "não há
  campo de série nem de foto do quadro" (it checks the labels of the simulado, including the wizard's group).

## Rules and guarantees

The rules below are enforced by `web/eslint.config.js` (run by `make lint-web`), by the TypeScript
settings or by the tests named. A rule without a guarantee is not written here.

- **Route files use their own route object.** `useParams({ from })` and `useSearch({ from })` are errors:
  use `Route.useParams()` from the route file itself (`no-restricted-syntax`).
- **Modules are imported through their `index.ts`.** Code outside `src/modules/<domain>/` imports only
  `modules/<domain>`; inside a module, a relative import of another module is an error
  (`no-restricted-imports`). `components/`, `lib/` and `api/` import no module.
- **Shared pieces are not rewritten by hand:**
  - a fixed hex colour in a `.ts`/`.tsx` file is an error (use a token from `styles.css`, for example
    `text-ink`, `bg-board`, `bg-marker`, `text-red`);
  - `toLocaleString` outside `src/lib/formatting.ts` is an error (use `formatNumber` and the others);
  - the `shadow-card` class outside `src/components/ui/Card.tsx` is an error (use `<Card>`);
  - a `keydown` listener is an error: a shortcut is a real `<Button>` or link.
- **A function has at most 100 lines (blank lines and comments not counted), a file at most 300**
  (`max-lines-per-function`, `max-lines`).
- **Hooks follow the React rules,** with `react-hooks/exhaustive-deps` as an error.
- **TypeScript is strict:** `strict`, `noUnusedLocals`, `noUnusedParameters`, `noFallthroughCasesInSwitch`
  (`web/tsconfig.json`); `make types-web` runs `tsc --noEmit`.
- **Formatting is Prettier's:** `printWidth` 110, double quotes, trailing commas `all`, LF line endings
  (`web/.prettierrc.json`); `make lint-web` runs `format:check`.
- **The API types are generated, never edited:** `make types-check` fails when `types.ts` is out of date.

## Points of attention

- **The legacy stored copy is not imported.** The key `ensaio-seduc-ce-v1` of the legacy page is not read; a
  candidate who used the old page starts with an empty history in the new app.
- **AEE has no 2018 themes** and no 2018 statistics row; the screens show the 2026 syllabus only.
- **A reload keeps the result but not the clocks.** The last evaluation is kept in the copy (`lastEvaluation`),
  so the result stays on the screen. The lesson clock and the 5-minute questioning clock are not restored: after
  a reload the questions stay, without the countdown. The panel's plan review is not kept (it is asked again).
- **A failed save is silent.** `storage.write` ignores a full quota or a private window; a long transcript can be
  lost on reload without a warning. Showing it needs a decision on where the warning goes.
- **Security headers and asset caching are not set.** `docker/Caddyfile` has no `X-Content-Type-Options`,
  `Referrer-Policy` or `Cache-Control` for `/assets/*`; the fix belongs to the Docker area, not to `web/`.
- **The 2026 result date is copy from the legacy page** ("previsto para 22/12/2026"); it goes stale.
- **The `/simulado` 2018 button is disabled, not redirected,** when a subject has no 2018 themes (the legacy drew
  the 2026 list). The explanation sits under the button.
- **Initial JS budget.** `web/scripts/bundle-budget.mjs` runs at the end of `npm run build` and fails above 250 KB
  gzip of the scripts that `dist/index.html` loads.
- **The axe check of the route smoke was added after the last e2e run.** `web/e2e/routes.spec.ts` now runs axe
  (serious and critical, WCAG 2.2 AA) on every route in both themes; `make e2e` must be run to confirm it.
- **Drills switch on a change of drill or topic.** Switching the drill or the topic drops the transcript and the
  feedback of the current try (the workspace starts clean) and stops the microphone; the last result of each drill
  stays in `drillResults`.
- **Dictation depends on the browser.** Firefox and most phones have no Web Speech API: the screen says so and
  the candidate types the transcript. The browser decides the recognition language; `languageFor` sets it.
- **Speech synthesis reads the question aloud** with the subject's language; the candidate can also read it
  with the button of each question.
- **Development port:** `vite.config.ts` defaults to 5173, but `make dev-web` passes `--port 8772 --strictPort`
  (the project's port, see `docs/system/operations.md`).
- **The plan `.doc` is HTML under a `.doc` name.** Word opens it; other editors may show the markup.
- **The panel is reached through the same origin.** The browser never calls another host, so there is no CORS
  configuration to keep in step.
