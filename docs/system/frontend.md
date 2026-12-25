# Frontend

The web app is the whole product the candidate sees: six tabs (the starting path, how it works, themes, the
rehearsal, the drills, the history), in pt-BR, each drawn as one whiteboard of the exam room (visual identity:
`specs/04-visual-identity-the-whiteboard.md`, see "Visual identity" below). Spec of the training
features: `specs/02-from-zero.md`. It is a Vite + React 19 + TypeScript strict single page
app with Tailwind v4, TanStack Router (one lazy chunk per screen) and TanStack Query (only for the
catalog). It has a login (accounts, `specs/03-accounts.md`) and no database: the candidate's drafts and history live in
this browser's `localStorage`, one copy per signed-in person. Spec: `specs/01-architecture.md`, section "Frontend".

## Where it is

| File | Role |
|---|---|
| `web/src/main.tsx` | Mounts the app: a `QueryClient` (30 s stale time, one retry), the router, the fonts and `styles.css` |
| `web/src/router.tsx` | The route paths (`ROUTE_PATHS`), `createAppRouter` (also used by the tests) |
| `web/src/routes/*.tsx` | One file per screen, exporting `Screen`; `root.tsx` is the layout (`Shell`) |
| `web/src/modules/shell/` | The room around the board: the desktop rail and the phone bar with its drawer (`Navigation.tsx`, `Drawer.tsx`), route error and not-found screens |
| `web/src/modules/accounts/` | The accounts: sign-in, forced password change, "Minha conta", the admin's "Usuários", the route guard (`guard.ts`), the user menu at the foot of the rail |
| `web/src/modules/guide/` | "Como funciona": the rules of the exam, the roteiro, the plan, the barema, the 2018 statistics |
| `web/src/modules/themes/` | "Temas": subject picker, the 2018 themes and the 2026 syllabus, "Ensaiar" |
| `web/src/modules/rehearsal/` | "Simulado": the five-step rehearsal and its hook |
| `web/src/modules/history/` | "Histórico": the saved rehearsals of this browser |
| `web/src/modules/start/` | "Primeiros passos": the seven-step path with checks, and the static mini-lessons |
| `web/src/modules/topics/` | The topic page (`/temas/$subject/$kind/$index`): the study guide and the model lesson, generated on demand |
| `web/src/modules/drills/` | "Treinos": one part of the lesson at a time, with the clock, dictation and the panel's feedback |
| `web/src/api/` | The HTTP client, the typed calls and the generated types (`types.ts`); `training.ts` holds the training calls (study, model lesson, plan coach, references, drills); the types come from `models.ts`; `accounts.ts` holds the session and admin calls, typed by `accounts-types.ts` (local names for the generated schemas) |
| `web/src/components/` | Shared pieces: `board/` (the screen skeleton: `Board` and its primitives), `icons/` (the product's own icon set), `motion/` (the marker-and-eraser motion primitives), `States.tsx` (loading, empty, error, `QueryView`), `ui/` (Button, Table, fields, `Callout` and `Note`, `ConfirmDialog`, and `Card` for floating surfaces only) |
| `web/src/lib/` | Browser adapters and pure helpers: storage, store, handoff, topic keys, speech, voice, sound, download, scoring, formatting, fonts, screen; the accounts' pure rules and adapters: `web/src/lib/session.ts` (the safe `voltar`, the wait of a 429, which 401 sends to sign-in), `web/src/lib/password.ts` (the rule and the readable generator), `web/src/lib/clipboard.ts` (copy, with a fallback to select the text) |
| `web/src/styles.css` | Design tokens (colours light and dark, type sizes, layers, motion), the base, the `dark` variant; imports `web/src/styles/` |
| `web/src/styles/` | One stylesheet per area: `board.css` (the skeleton), `motion.css` (every keyframe), `shell.css`, and one per module |
| `web/src/lib/motion.ts` | The motion tokens in milliseconds (`DURATION`) and `reducedMotion()` |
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
| `/entrar` (`?voltar=`) | `web/src/routes/login.tsx` | `modules/accounts` (`LoginScreen`) | Entrar (no tab; the only screen without a session) |
| `/trocar-senha` | `web/src/routes/change-password.tsx` | `modules/accounts` (`ChangePasswordScreen`) | Troque sua senha (no tab; forced for a new or reset account) |
| `/conta` | `web/src/routes/account.tsx` | `modules/accounts` (`AccountScreen`) | Minha conta (no tab; in the user menu) |
| `/admin/usuarios` | `web/src/routes/admin-users.tsx` | `modules/accounts` (`AdminUsersScreen`) | Usuários (no tab; in the user menu, admins only) |

The navigation is `TABS` in `shell/Navigation.tsx` (six, in that order), grouped as Preparar, Praticar and Você. From
1024 px it is a rail on the left with the person's `UserMenu` at its foot; below it a 52 px bar holds the wordmark and
a menu button that opens the same groups in a native `<dialog>` drawer (`shell/Drawer.tsx`). The router
(`web/src/router.tsx`) lists the concrete URLs in `ROUTE_PATHS` for the browser tests; the topic screen has a sample
URL (`/temas/Língua%20Portuguesa/t2018/0`) and no tab.

`web/src/routes/root.tsx` is the root route: it renders `Shell` and `NotFound` for unknown paths
(`notFoundMode: "root"`). The router's `defaultErrorComponent` is `RouteError` (the product's error
screen with "try again"), and `defaultPendingComponent` is `Loading`. `defaultPreload: "intent"` loads a
screen's chunk when the link is hovered or focused. The screen titles come from `TABS`; the navigation marks the
current screen in marker blue (`aria-current`) and `Shell` moves the focus to the screen on each route change.

## Modules

Each module has an `index.ts` that exports its screen, and other code imports a module only through it
(see the import rule under "Rules and guarantees").

### `guide`
`GuideScreen` is one board: `Intro.tsx` writes the exam facts on the header (`ExamFacts`) and makes "20 minutos" the
dominant figure (`IntroSection`, with "Ir para o Simulado" under it); `Facts.tsx` (the facts list), `Practice.tsx`
(rules, roteiro, tips, the plan section), `Example.tsx` (the example board drawn in three `Areas`), `Barema.tsx` (the
rubric in the edital's words, on a magnet sheet, with a fixed column layout so the 2026 column never clips),
`Stats.tsx` (the 2018 statistics, read with `useQuery` from `/api/stats-2018`, figures in ink) and `Sources.tsx` (the
sources as a plain list). Static copy, except the statistics.

### `themes`
`ThemesScreen` (the pilot of spec 04: the subject written in marker as the dominant element, the 2018 themes marked with
numbered draw balls) keeps the chosen subject in `localStorage` (through `loadState`/`saveState`), reads the
subjects from `/api/subjects` with `useQuery`, and renders `ThemeList`: the ten 2018 themes (numbered) and
the 2026 syllabus, each with "Estudar" and "Aula modelo" (links to the topic page, `?view=estudo` or `?view=aula`)
and "Ensaiar". "Ensaiar" goes through `useHandover` (see `rehearsal`): it saves the subject, the theme label and the
theme text into the stored state and navigates to `/simulado`, asking first when that would replace a written plan
or cut. AEE has no 2018 list: the screen says so.

### `start`
`StartScreen` (`/comecar`, the first tab): seven steps in order (`steps.ts`, `STARTING_STEPS`), each with a checkbox
saved in `startingDone` (`setStepDone` keeps the order of the steps; `nextStep` names the next one). Every step
links to its screen. Below the steps, the static mini-lessons of `lessons.ts` (the plan, the observable verbs, the
board in three areas, voice and posture, the 20 minutes, how to answer the panel). No model call. The dominant element
(`NextStepDominant.tsx`) is the next step's title in marker, "Passo N de 7" under it and its link as the one primary;
with all done, "Caminho concluído" and "Ir para o Simulado". Each step is a `StepRow` (a marker tick is drawn when it
is checked); each mini-lesson a `MiniLessonBlock`.

### `topics`
`TopicScreen` (`/temas/$subject/$kind/$index`) reads the topic from the URL (`parseTopicKey` in `lib/topicKeys.ts`: a kind
`t2018` or `p2026` and a plain whole-number index, so `007` is no topic; `topicTextOf` finds the text in the catalogue,
else "Tema não encontrado"). Two
tabs, "Estudo" and "Aula modelo", are links that set `?view=`, validated by the route (`validateSearch` in
`web/src/router.tsx`). The screen reads the route params with `getRouteApi`, not `useParams({ from })`.

Each tab is `Generated` (`Generated.tsx`), fed by `useGenerated` (`useGenerated.ts`): the cached text is read first
(`GET`), and a 404 whose kind is `not-generated` (`isNotGenerated`, the `kind` that `ApiError` keeps) is read as
"not generated yet": the screen then offers "Gerar explicação" or "Gerar aula modelo". While the model works the
button stays in place, busy ("Gerando…", `aria-disabled`, so a second click does nothing), and a status line says
"A IA está preparando… leva até 1 minuto"; when the text arrives the status line says "Pronto. O texto está abaixo."
and the focus goes to the sheet's heading (`tabIndex={-1}`). A failure is the Portuguese `detail` with "Tentar de novo". The generation's mutation
has a key per topic and `pending` comes from `useIsMutating`, so switching tab during a generation and coming back shows
it still running, not the button again. A generated text goes into the query cache. The board (`TopicBody.tsx`) has the theme in marker as the dominant
element, the two views as links (`TopicViews.tsx`, the current one marked in marker), and the view's panel
(`TopicPanels.tsx`). `StudyView.tsx` shows, on a magnet sheet ("Explicação do tema", a 70-character reading column), the study guide (essentials, key concepts as a
definition list, the everyday example, common mistakes, likely questions with the answer behind a `<details>`,
references); `LessonView.tsx` shows, on a blue-magnet sheet ("Aula modelo"), the cut, the plan, the minute-by-minute
script as a list marked by its minutes, the board drawn in three `Areas`, and why it works. `Sections.tsx` holds `Part`
(one titled part of a sheet). "Usar este plano no simulado" and "Ensaiar este tema" hand the theme over
through `useHandover` (`rehearsal/useHandover.tsx`): `sendToRehearsal` (`lib/handoff.ts`) writes it and the screen
goes to `/simulado`. When the rehearsal already holds written work that the handoff would replace, the product's
`ConfirmDialog` asks first ("Trocar o plano" / "Manter o meu"; "Ensaiar sem o plano" / "Manter o meu plano"). There is
no undo, so the dialog says so.

### `rehearsal`
The simulado is one board (`RehearsalScreen` → `RehearsalBoard`): the header writes the facts (`RehearsalFacts`:
subject, theme, 20 and 5 minutes); the drawn theme is the dominant element (`ThemeDominant`, written in marker and wiped
on a new draw); then five steps in a list (`StepList`, `StepRow`) with **one step open at a time** (`useOpenStep`; focus
inside a step keeps it open). A closed step is one line: its number or a marker tick when done, its title and a
handwritten summary (`stepStatuses` in `stepStatus.ts`). The default open step is `nextStep` (`steps.ts`): theme, then
the plan until any plan field has text, then lesson, questions, result. The plan's view state and its review live in
`usePlanPanel`, so closing the step loses nothing.

1. `ThemeStep`: subject, draw of a 2018 theme or of a 2026 topic (`draw.ts`, which takes an injected
   `random` for the tests), or a typed theme; the candidate's cut (`recorte`). A new theme starts its own result: a
   draw, a new subject or typing over a drawn theme clears the evaluation, the questions, the transcript and the
   duration (`RESULT_RESET` in `lib/store.ts`). Editing a typed theme keeps them. A draw does not clear the plan or the
   cut; only a handoff from another page replaces them (and asks first).
2. `PlanStep`: the five plan fields on a magnet sheet (`PlanFieldsSheet`, fields from `planFields.ts`), the review on a red-magnet sheet (`PlanReview`); "Revisar o plano com a banca" streams the panel's plan review (`usePlanReview`);
   "Baixar plano (.doc, Verdana 9)" saves the plan as a `.doc` (`download.ts`). The panel's review has a status line
   ("A banca terminou o parecer.") that is always in the page: the text itself is not a live region. Two modes above the fields:
   "Escrever livremente" (the fields) and "Montar com ajuda" (`PlanWizard.tsx`): one question at a time (`WIZARD_STEPS`
   in `wizardSteps.ts`: the cut, objectives, content, methodology, assessment, references), each with a short
   explanation and an example. The examples are neutral (any subject). The question is kept in `PlanStep` when the mode
   switches, and each new question moves the focus to its title. The answer box is the plan field itself, so both modes
   show the same text.
   "Pedir sugestão" posts `/api/coach/plan-step` (`WizardSuggestion.tsx`) with what is written in the box as
   `notes`; "Usar sugestão" and "Usar esta" fill the field. The references question lists
   `GET /api/subjects/{subject}/references` (`WizardReferences.tsx`) and "Adicionar" appends a citation on its own line.
3. `LessonStep`: the lesson with the wall clock (`LessonClock`; "relógio coberto" while hidden; amber after 15 minutes), the dictation (`useDictation`),
   the transcript field, the optional 15-minute beep, and the end of the lesson with its duration.
4. `QuestionsStep`: after the lesson, the three panel questions (`/api/panel/questions`), read aloud with
   `speak` (`voice.ts`), each with its own dictation target (`QuestionCard`, the question in the examiners' red) and a 5-minute countdown
(`useCountdown`, shown by `Countdown`); asking goes through `useAskQuestions`.
5. `ResultStep`: the evaluation (`/api/panel/evaluation`) on the score sheet (a magnet sheet; the total as a rolling
number; an elimination in red with words), its score, the details (`ResultScore`,
   `ResultDetails`, `AspectList`, `ResultView`), the "Copiar pedido para outra IA" button
   (`/api/panel/evaluation-prompt`, through `useResultActions`), and the history entry (`historyEntry`).

Shared state lives in `useRehearsalSession` (`useRehearsalSession.ts`): it holds the stored state, the
lesson timer, the dictation and the questioning countdown, and every step reads and changes state through
that one object. The state is saved to `localStorage` on each change (an effect on `state`).

`useHandover.tsx` holds the handoff of "Ensaiar" and "Usar este plano" (`THEME_ASK`, `LESSON_ASK`: the questions asked
before a replacement, and the `ConfirmDialog` they open). The intro explains "arguição" and "barema" in plain words.

Files: `context.ts` (builds the request bodies: `lessonContext`, `questionsRequest`, `evaluationRequest`,
and the transcript limits), `metrics.ts` (words, words per minute, fillers), `transcript.ts` (run
separators and stamps), `timer.ts` (clock text and constants), `evaluation.ts` (the summary the screen
shows and the history line), `draw.ts`. `index.ts` exports the dictation, the countdown, `draw`, `formatClock` and
`lessonContext` for the drills (the other modules import nothing from inside this one).

### `drills`
`DrillsScreen` (`/treinos`), one board: the four drills of `DRILLS` as rows (`DrillChoice`; the chosen one underlined with
"Escolhido") (`drills.ts`: intro 3 min, concept 5, closing 3, answer 2),
the last result of each (kept in `drillResults`), and the topic: the saved rehearsal's theme as the default, or "Sortear
um tema" (`TopicPicker`; `drawableTopics`, the 2018 themes and the 2026 syllabus). The dominant element is the chosen
part (its name and goal); with no topic yet it asks for one. The drill keeps its own topic: drawing here does
not write the rehearsal's subject, theme or result. `DrillWorkspace` (keyed by drill and topic, so a change starts
clean) runs `useDrillSession`: the clock (`DrillClock`: the wall clock, a `role="timer"`, with the dictation's state), the dictation (`useDictation`, with the
typing fallback: the transcript is always editable and a notice says when the browser has no dictation), the end of
the drill (by the clock: the microphone stops and the status says `TIME_OUT_NOTICE`, "Tempo esgotado. Na prova, a banca
interromperia aqui."; by "Parar agora": the clock freezes where it was, no alarm, and the status says "Treino
encerrado"), the question of the "answer" drill (`POST /api/panel/drill-question`, asked before the feedback), and
"Receber retorno" (`POST /api/panel/drill-feedback` with the context, the drill, the transcript and the spoken seconds).
"Receber retorno" is on only when the drill is not running, the dictation has stopped, the question (if any) is asked,
and the answer has 25 words (`MIN_WORDS_FOR_FEEDBACK`, the server's 422 limit); otherwise a line under it says why. The
saved duration is the one sent. The context carries the saved plan and cut only when the drill's theme is the saved one.
`FeedbackCard.tsx` shows, on a magnet sheet, the verdict (Bom, Quase, Refazer, in the examiners' marker), the strengths,
the fixes with their ready sentence, the next try, and "Tentar de novo" at its foot. `QuestionBox.tsx` writes the
"answer" drill's question in red marker.

### `history`
`HistoryScreen` is one board: the best score is the dominant figure (a rolling number) with its theme and date; `HistoryRows`
lists `history` from the stored state, newest first, one row per rehearsal (the theme in marker, the score at the
right, "Eliminado" in red with an icon below 12.5). With no rehearsal it points to the Simulado. Each entry is a `HistoryEntry`
(`when`, `subject`, `theme`, `score`, `pedagogical`, `specific`, `focus`). The list is capped at 50
entries (`MAX_HISTORY`).

### `accounts`
`guard.ts` (`guardRoute`) runs as the root route's `beforeLoad`, before every screen. `/entrar` is the only path it lets
through without a session. Any other path reads `GET /api/auth/me` (`ensureQueryData`, so the cached person answers at
once): a 401 throws a redirect to `/entrar?voltar=<the page asked>`; `mustChangePassword` redirects to `/trocar-senha`
before anything else (and `/trocar-senha` without the need goes to `/`). Once the person is known the guard sets the
store's owner and adopts the old copy (see "localStorage schema").

- `LoginScreen`: e-mail and password (`PasswordField`: show/hide, no hover). The messages come from `loginErrorMessage`
  (`messages.tsx`): 401 "E-mail ou senha incorretos…", 403 "Esta conta está desativada…", 429 "Muitas tentativas. Espere
  N minutos…" with the `Retry-After` of the answer (`waitText`). After success: the forced change if needed, else the
  `voltar` when it is a path of this app (`safeReturnPath`), else `/`. The `voltar` of another site is refused.
- `ChangePasswordScreen` and `AccountScreen` (`/conta`) share `PasswordChangeForm`: the current password, then the new one
  twice (at least 8 characters, `checkPasswordChange`). Success clears the forced change in the cache.
- Each account screen is one board. `AdminUsersScreen`: for an administrator only (anyone else reads "sem permissão" and no list is asked). `UsersTable`
  shows name, e-mail, type, state and last sign-in; each row's actions are `UserActions`: "Redefinir senha" (`ResetPanel`, with the new initial password; its submit is outline, so "Novo usuário" stays the one solid action),
  "Desativar"/"Reativar" and "Tornar administrador"/"Tornar usuário". The admin's own row cannot be deactivated or demoted:
  the buttons are disabled and the row says why (`selfLockReason`). "Novo usuário" (`NewUserForm`) takes name, e-mail,
  the initial password and the type. "Gerar senha" (`generatePassword`, readable: no 0, o, 1, l, i) fills a password to copy
  (`copyText`, shown handwritten by `PasswordHandout`) and send; the form is a magnet sheet; the person changes it at the first sign-in.
- `UserMenu` (at the foot of the rail and of the phone drawer, opening upwards): the name, with "Minha conta", "Usuários" (admins only) and "Sair" (the server ends the
  session, the cache is cleared, then `/entrar`). Escape closes it and gives the focus back to the name.
- Rules of the forms as pure functions: `rules.ts` (`checkNewUser`, `isOwnRow`, `selfLockReason`) and
  `PasswordChangeForm.tsx` (`checkPasswordChange`).

### `shell`
`Shell` (the rail, the phone bar, `<Outlet/>`), `Navigation.tsx` (`TABS`, `NavGroups`, `Wordmark`), `Drawer.tsx`
(`NavDrawer`), `Errors.tsx` (`RouteError`, `NotFound`). On `/entrar` and `/trocar-senha` there is no navigation and the
column narrows to 520 px; with a person signed in the rail shows the `UserMenu`. The document titles of the account screens
are in `ACCOUNT_TITLES`. The document title comes from `titleFor`:
the tab's title, or for a topic page "Subject · Tema 1 (2018) · app name". A route change waits until the router is
idle (the screen is lazy), then moves the focus to the screen's `h1` (the main region when there is none).

Shared by the modules: `components/States.tsx` (`Loading`, `Empty`, `ErrorView`, `QueryView`) and `components/ui/`.
Live regions are used sparingly: the end of a drill (`role="status"`), the suggestion when it arrives, the plan review.

## Browser adapters (`web/src/lib/`)

These are the only places that touch browser APIs today, so the tests can replace them. No lint rule enforces
that; it is a convention checked by review.

| File | What it wraps | Behaviour |
|---|---|---|
| `web/src/lib/handoff.ts` | the rehearsal's saved state | `sendToRehearsal(patch)`: writes the theme, the cut and the plan a page hands to `/simulado`, keeping the rest of the copy; a theme that changes starts clean (cut, plan and result go, `RESULT_RESET`). `themeReplacesWork` and `lessonReplacesWork` say when a handoff would throw written work away (the dialog asks then). |
| `web/src/lib/topicKeys.ts` | the URL of a topic | `parseTopicKey`, `themeLabelFor`, `topicFromPath` (the topic of a `/temas/...` path, for the document title). Pure: the shell uses it without importing a module. |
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

- **Key:** `ensaio-seduc-ce:<userId>`, one per signed-in person; **version:** `1` (`STORE_KEY`, `STORE_VERSION`,
  `storeKeyFor` in `store.ts`). The guard sets the owner (`openStoreFor`); with no owner (signed out) `loadState` returns
  the fresh state and `saveState` writes nothing, so two people on the same computer never share a draft.
- **Adoption, once:** the old un-namespaced key `ensaio-seduc-ce` (written before accounts) is moved to the first
  signed-in person's key when that key is empty, and removed either way (`storage.adopt`). A second person starts fresh.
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

- **Every call** (`client.ts`, `send`) sends `credentials: "include"` and the header `X-Requested-With: ensaio`, which the
  API checks on state-changing calls. A 401 from any call except `/api/auth/me`, `/api/auth/login` and
  `/api/auth/password` (their 401 is part of the flow) sends the person to `loginUrl(<current path>)`, unless they are
  already on `/entrar`. The navigation is replaceable (`setUnauthorizedHandler`), so the tests do not navigate.
  A 429 keeps its `Retry-After` in `ApiError.retryAfter`.
- `accounts.ts`: `fetchMe`, `login`, `logout`, `changePassword`, `fetchAdminUsers`, `createUser`, `updateUser`,
  `resetPassword`, and the query keys `accountKeys`. The shapes are in `accounts-types.ts`: only local names
  for the generated schemas of `types.ts` (a user id is a number).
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

`specs/04-visual-identity-the-whiteboard.md` is the identity: **the whiteboard of the exam room**. Each screen is one
`Board` (`web/src/components/board/`): `BoardHeader` (a dateline in marker, the screen's only `h1`, a row of `Written`
facts), `BoardBody`, `Areas` (the board in two or three areas split by dashed marker lines), `Sheet` (a paper document
held by a magnet: the barema, the plan, a generated guide), `Line`, `BoardSection`, `BoardRow`, `Dominant` (the one
element the screen is about, underlined by a marker stroke), `DrawBall`, `WallClock`, and the `Ledge` (the marker tray
at the foot, where instructions and secondary actions are written as a sentence). `Card` is only a floating surface.

Meanings: blue marker (`--marker`) is what the candidate wrote or did; red (`--red`) is the examiners' correction;
green (`--go`) is the one solid main action of a screen (`Button variant="primary"`); amber (`--time`) is the clock;
links are underlined ink. Two layers of text: set type for what the app prints, Kalam (`--font-hand`) for what the
candidate and the examiners write.

Typefaces, all from `@fontsource`: Bricolage Grotesque (titles, figures, the clock), Atkinson Hyperlegible (interface and
reading), Kalam (the handwritten layer). Sizes are the tokens `text-small`, `text-body`, `text-heading`, `text-title` and
`text-figure`.

Motion is marker and eraser (`web/src/components/motion/`): `MarkerStroke` (a tick, circle or underline drawn by a
marker), `Wipe` (the eraser before new writing), `Snap` (a magnet sheet settling), `RollingNumber`. Every keyframe is in
`web/src/styles/motion.css` or an area sheet and moves only `transform`, `opacity` or stroke dashes; durations are the
`--motion-*` tokens, mirrored by `web/src/lib/motion.ts`; `prefers-reduced-motion` makes each an instant swap. Layers come
from `--z-raised`, `--z-sticky`, `--z-drawer`, `--z-modal`, `--z-toast`. Icons are drawn in `web/src/components/icons/`
(24 px grid, 1.75 px round stroke).

Each colour token is declared once in `styles.css` as `light-dark(light, dark)`; `color-scheme` (the system, or
`data-theme`) picks the value: a white board in daylight, a green slate in chalk after hours.
`web/tests/styles/contrast.test.ts` checks the text pairs (4.5:1) and the control edges and focus (3:1) in both themes.

## Tests

- **Unit and component (Vitest, jsdom):** 44 files under `web/tests/` (`lib/`, `rehearsal/`, `modules/`, `start/`, `topics/`, `drills/`,
  `components/`, `api/`, `accounts/`, `router.test.ts`). `helpers/api.ts` answers `GET /api/auth/me` with an ordinary signed-in
  person by default (`ACCOUNT` in `helpers/data.ts`); a test of an admin passes `ADMIN_ACCOUNT`. `setup.ts` sets the store's
  owner for every test. `web/tests/helpers/screen.tsx` (`renderScreen`) renders a screen through the real
  `createAppRouter` with an in-memory history; `web/tests/helpers/api.ts` (`fakeApi`) answers the API calls. The
  speech tests run against a fake recogniser; `voice.ts` and `sound.ts` have no test file. `vite.config.ts` runs them in threads, with
  coverage floors of 60% (lines, statements, functions, branches) over `src/`, excluding `web/src/api/types.ts`,
  `main.tsx` and `.d.ts` files.
- **E2E (Playwright):** `web/e2e/`. `routes.spec.ts` checks that every route of the router answers, in both themes, and runs axe on it (serious and critical failures fail); `mobile.spec.ts`
  checks that no screen scrolls sideways at 390 × 844, that the phone bar is at most 56 px and its menu opens, and that the 2018 results table scrolls inside its own box; `flows/login.spec.ts` drives
  sign-in (a page asked without a session returns to it, a wrong password, sign-out, the forced change); `flows/plan.spec.ts` drives the plan flow; `flows/topic.spec.ts` opens a topic, generates its study guide, and checks that the marked tab's text is not its background, in light and dark (the API is
  mocked with `page.route`; the `not-generated` answer comes from `api-mock.ts`). The API is mocked
  per test with `page.route` (`e2e/api-mock.ts`), so the browser tests need no backend and no model. The
  Playwright config builds and serves the app on port 4173; `make e2e` also starts the real API on 8773 and
  waits for `/health`.
- **Screenshots for the audit:** `make audit-shots` runs the Playwright project `audit` (`web/e2e/audit/capture.spec.ts`, not part of `make e2e`): every screen at 390, 768 and 1280 px, light and dark, into `web/audit-shots/` (git-ignored), with the same mocks (`e2e/api-mock.ts`).

Guarantees with the test that checks each one:

- **Without a session, every screen but `/entrar` goes to sign-in, and comes back to the page asked.** `web/tests/accounts/guard.test.tsx`, "sem sessão, qualquer tela manda para entrar, com a página de volta"; `web/e2e/flows/login.spec.ts`, "sem sessão, entra e volta à página pedida".
- **A forced password change comes before any screen.** `web/tests/accounts/guard.test.tsx`, "com troca obrigatória, toda tela vai para trocar a senha"; `web/e2e/flows/login.spec.ts`, "troca obrigatória".
- **The `voltar` is a path of this app only (no open redirect).** `web/tests/lib/session.test.ts`, "recusa outro site, com ou sem protocolo (open redirect)"; `web/tests/accounts/login.test.tsx`, "uma página de volta de outro site é ignorada".
- **Sign-in messages: wrong password, rate limit with the wait, inactive account.** `web/tests/accounts/login.test.tsx`, "senha errada…", "muitas tentativas (429)…", "conta desativada…".
- **Every call sends the session cookie and the CSRF header; a 401 sends to sign-in, except the flow's own 401.** `web/tests/api/session.test.ts`, "cada chamada leva a sessão e o cabeçalho de CSRF" and "401 leva para entrar, com a página de volta".
- **The password is at least 8 characters, and the new one is typed twice.** `web/tests/accounts/password.test.tsx`, "a senha nova tem pelo menos 8 caracteres" and "as duas vezes da senha nova precisam ser iguais"; `web/tests/lib/password.test.ts`.
- **A generated password is readable (no 0, o, 1, l, i) and passes the rule.** `web/tests/lib/password.test.ts`, "não tem 0, o, 1, l nem i".
- **Only an administrator sees the users list and the "Usuários" entry.** `web/tests/accounts/admin.test.tsx`, "quem não é administrador vê 'sem permissão'…" and "no menu da conta, quem não é administrador não vê 'Usuários'".
- **An administrator cannot deactivate or demote his own account.** `web/tests/accounts/admin.test.tsx`, "a própria linha: não pode desativar nem rebaixar, e diz por quê".
- **Two people on the same browser never share a draft; the old copy is adopted once.** `web/tests/lib/store-account.test.ts`, "duas pessoas no mesmo navegador não misturam rascunhos" and "a cópia antiga some depois da adoção".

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

- **"Receber retorno" waits for 25 words and for the drill to stop.** `web/tests/modules/drills.test.tsx`, "menos de 25 palavras" and "durante o treino não há retorno".
- **"Parar agora" freezes the clock: no alarm, no "tempo esgotado", and the saved duration is the spoken one.** `web/tests/modules/drills.test.tsx`, "'Parar agora' congela o relógio"; `web/tests/rehearsal/countdown.test.tsx`.
- **Drawing a theme for a drill does not change the rehearsal.** `web/tests/modules/drills.test.tsx`, "sortear um tema no Treinos não mexe no tema do Simulado"; "o treino manda o plano do Simulado só quando é do mesmo tema".
- **A new theme starts without the result of the old one.** `web/tests/modules/rehearsal-fixes.test.tsx`, "sortear outro tema zera a avaliação", "trocar a disciplina limpa o tema digitado", "digitar sobre um tema sorteado zera o resultado".
- **A handoff of another theme clears the cut and the plan; the same theme keeps them.** `web/tests/lib/handoff.test.ts`; `web/tests/modules/themes.test.tsx`, "pergunta antes de trocar"; `web/tests/modules/topic-handover.test.tsx`.
- **"Usar este plano" and "Ensaiar" ask before replacing written work; cancelling keeps the work.** `web/tests/modules/topic-handover.test.tsx`; `web/tests/components/confirm-dialog.test.tsx`.
- **A generation survives a tab switch and is not started twice.** `web/tests/modules/topic-handover.test.tsx`, "voltar à aba com a geração em curso mostra 'Gerando…' e não gera de novo".
- **When a generated text arrives, the focus goes to it and the status line says so.** `web/tests/modules/topic-handover.test.tsx`, "quando o texto chega, o foco vai para ele".
- **A citation already in the plan is not added again.** `web/tests/rehearsal/wizard-steps.test.ts`, "'appendLine' não acrescenta uma linha que o texto já tem"; `web/tests/modules/rehearsal-fixes.test.tsx`, "uma referência já adicionada não entra duas vezes".
- **The wizard keeps its question across the mode switch, and moves the focus to each new question.** `web/tests/modules/rehearsal-fixes.test.tsx`, "voltar ao modo de ajuda abre na mesma pergunta" and "'Próximo' move o foco para a pergunta nova".
- **The panel's review is announced once it ends, by a status line that is always in the page.** `web/tests/modules/rehearsal-fixes.test.tsx`, "o texto do parecer não é região viva".
- **The wizard's examples do not belong to one subject.** `web/tests/rehearsal/wizard-steps.test.ts`, "nenhum exemplo fala de uma disciplina só"; `web/tests/modules/rehearsal-fixes.test.tsx`, "os exemplos do assistente não são de uma disciplina só".
- **A topic index has one URL: `007` is no topic.** `web/tests/topics/topic.test.ts`, "'007', '0 ' e '+1' não são índices".
- **A topic page names the topic in the document title, and a route change moves the focus to the screen's title.** `web/tests/modules/shell.test.tsx`, "uma aula do tema tem o tema no título do documento" and "trocar de aba muda o título do documento e leva o foco ao título da tela".
- **The marked tab's text is visible: the link colour does not win over the button's.** `web/tests/styles/contrast.test.ts`, "o texto do botão primário fica visível"; `web/e2e/flows/topic.spec.ts`, "o texto da aba 'Estudo' é visível" (light and dark).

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
  - the `shadow-card` class outside `src/components/ui/Card.tsx` is an error;
  - importing `Card` or `CARD_CLASS` in `routes/` or `modules/` is an error: a screen is one `Board` (spec 04 §2);
  - a `keydown` listener is an error: a shortcut is a real `<Button>` or link.
- **A function has at most 100 lines (blank lines and comments not counted), a file at most 300**
  (`max-lines-per-function`, `max-lines`).
- **Hooks follow the React rules,** with `react-hooks/exhaustive-deps` as an error.
- **TypeScript is strict:** `strict`, `noUnusedLocals`, `noUnusedParameters`, `noFallthroughCasesInSwitch`
  (`web/tsconfig.json`); `make types-web` runs `tsc --noEmit`.
- **Formatting is Prettier's:** `printWidth` 110, double quotes, trailing commas `all`, LF line endings
  (`web/.prettierrc.json`); `make lint-web` runs `format:check`.
- **The API types are generated, never edited:** `make types-check` fails when `types.ts` is out of date.
- **Message boxes use `Callout`, with no bar down one side.** A notice, a warning or an error is a full 1 px
  border in its tone, a tint and a leading icon (`Callout`; `Note`, `ErrorView` and `FormAlert` render it). The model
  lesson's minute timeline is the only bar of this kind, because there the bar marks the minute.
  `web/tests/components/ui-guards.test.ts`, "nenhum arquivo de src/ usa border-l-4, fora a linha do tempo da aula modelo".
- **Table heads are sentence case, not tracked capitals.** `TH` in `web/src/components/ui/Table.tsx` is
  `font-semibold` and has no `uppercase` or `tracking-`. `web/tests/components/ui-guards.test.ts`, "TH não usa uppercase
  nem tracking".
- **One solid primary per screen.** The study screen shows one solid action ("Gerar explicação") and the rehearsal
  shows only the action of the step the candidate is on (`nextStep`). The admin form has one solid button ("Criar
  usuário"; "Fechar cadastro" is outline). `web/tests/modules/topic-rehearsal-fixes.test.tsx`, "Uma ação sólida por
  tela"; `web/tests/accounts/layout.test.tsx`, "um botão sólido por tela".
- **A selected tab or mode is marked with the ink underline, not the primary fill.** The tab "Estudo", the mode
  "Escrever livremente" and the drill chosen in `treinos` are never filled like a primary button.
  `web/tests/modules/topic-rehearsal-fixes.test.tsx`, "a aba marcada não usa o preenchimento sólido do botão primário"
  and "o modo escolhido aparece como marcado sem o preenchimento sólido".
- **Themes: "Ensaiar" is the one primary per topic; "Estudar" and "Aula modelo" are quiet links under the topic.**
  `web/tests/modules/themes.test.tsx`, "cada tema tem uma ação principal ('Ensaiar') e dois links discretos, sem botão
  sólido extra".
- **The users list is a table from 1024 px and rows between lines below it.** Each row holds the name, the role, the
  status and the actions. The e-mail breaks only after `@` and after each `.` (`<wbr>`), so an address never splits mid-word.
  `web/tests/accounts/layout.test.tsx`, "abaixo de 1024 px cada pessoa é uma linha com as ações, sem tabela" and "o
  e-mail tem pontos de quebra depois de @ e de cada ponto".
- **Sign-in during the 429 wait keeps the button off and counts down.** The button stays disabled until `Retry-After`
  has passed, and the text reads "Tente de novo em N s.". `web/tests/accounts/layout.test.tsx`, "o botão fica desligado
  e a contagem aparece até a espera acabar".
- **A failed evaluation shows the API's message in the error box, with "Tentar de novo".** The result step does not
  show it as a bare line. `web/tests/modules/rehearsal-review.test.tsx`, "avaliar com falha do servidor mostra o erro em
  destaque e 'Tentar de novo', que avalia de novo".
- **Each screen is one board, built from the identity's pieces.** `web/tests/skeleton.test.ts` (the frontend-standard
  template): the identity spec has all its sections, `components/board/` holds `Board.tsx` and at least five primitives,
  no screen imports `Card`, the icons and motion primitives exist with three or more `--motion-*` tokens, and every
  module has a stylesheet with rules. Each whole-screen test calls `expectOneBoard()` (`web/tests/helpers/screen.tsx`).
- **The craft floor.** `web/tests/craft-floor.test.ts`: no `transition-all` or layout transition, no `100vw`, `html` and
  `body` clip, no side bar on a rounded box, no tracked capitals, no middle dot (the document title is the one listed
  exception), fields at 16 px, every z-index from the layer scale, no `window.confirm`/`alert`, native selects, and the
  browser surfaces themed. `web/tests/keyframes.test.ts`: only compositor properties animate, reduced motion is
  honoured. `web/tests/focus-outline.test.ts`: focus outlines are solid, 2 px, in `--focus`, and never removed.
- **The phone bar is at most 56 px and its menu opens the sections and the account.** `web/e2e/mobile.spec.ts`, "a barra
  do celular tem até 56 px e o menu abre as seções e a conta".
- **The 2018 results table scrolls inside its own box at 390 px, never the page.** The wrapper of
  `table[aria-label="Resultado de 2018 por disciplina"]` on `/` has no horizontal overflow.
  `web/e2e/mobile.spec.ts`, "a tabela de resultados de 2018 cabe no seu bloco em 390 px".

## Points of attention

- **The legacy stored copy is adopted by the first sign-in on the browser**, from the key `ensaio-seduc-ce` written by
  the app before accounts (see "localStorage schema"). The key `ensaio-seduc-ce-v1` of the legacy page is still not read:
  a candidate who used that old page starts with an empty history in the new app.
- **An inactive account signs in like a wrong password.** The backend answers the same 401 for both (no hint that the
  e-mail exists), so the 403 message of `messages.tsx` ("conta desativada") is never shown today.
- **The forced change asks for the current password too.** The spec names the new password twice; the endpoint takes
  the current one as well (`POST /api/auth/password`), so the form has three fields.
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
- **A plan of another theme is kept until the candidate chooses.** Drawing a theme keeps the plan and the cut (only the
  result goes); "Ensaiar" and "Usar este plano" ask first when they would replace written work, and there is no undo.
- **The tab's link colour is in `@layer base`.** The rule `a { color: var(--marker) }` must stay in a layer, or the
  utility colour of the primary tab (`text-on-marker`) loses and the text disappears. `web/tests/styles/contrast.test.ts`.
- **Development port:** `vite.config.ts` defaults to 5173, but `make dev-web` passes `--port 8772 --strictPort`
  (the project's port, see `docs/system/operations.md`).
- **The plan `.doc` is HTML under a `.doc` name.** Word opens it; other editors may show the markup.
- **The panel is reached through the same origin.** The browser never calls another host, so there is no CORS
  configuration to keep in step.
