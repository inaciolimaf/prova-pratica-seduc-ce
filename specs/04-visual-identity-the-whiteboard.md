# 04 — Visual identity: the whiteboard

This changes spec 01, section "Frontend", line "Visual identity: keep the legacy one". That line was the whole
identity, and it was not enough: by the frontend audit of 2026-12-24 the app met the craft floor and had every
tell removed, and it still read as a generic form. Counts from that audit and the code:

- `Card` imported by 10 files in `modules/`; the Simulado is a heading over five stacked rounded cards, 3,400 to
  4,400 px tall at 390 px, with about 20 controls open at once;
- one stylesheet of 194 lines for six screens; zero `@keyframes`; one inline SVG and no icon set;
- the marker blue is at once the main action, the selected tab, every link and the focus ring;
- the header takes about 150 px of a 390 px phone;
- every element of a screen has the same weight: no screen survives the squint test.

The faces and the palette of the legacy page stay (the user chose them there); what was missing is everything
`frontend-standard`'s `references/ceiling.md` lists. Everything in specs 01 to 03 about behaviour and copy still
holds: this spec changes how screens are built and look, not what they do or say.

## 1. The concept

**The whiteboard of the exam room.** The edital says it plainly: "Só quadro branco. A candidata leva pincel e
apagador próprios." For twenty minutes the candidate's whole world is a white board, her markers and an eraser,
with three examiners watching. The app is where she practises standing at that board.

- Each screen is one board on the wall. What the app prints (rules, instructions, the barema) is set type; what
  the candidate writes (her theme, her cut, her plan, her answers) is marker handwriting on the board.
- The examiners write too: their corrections and their score are in red marker.
- Paper documents (the barema, the plan she hands in, the study guide) are sheets held on the board by a magnet.
- After hours the same board is a green slate written in chalk (the dark theme of the legacy page).

Screens whose layout it changes: the Simulado (one board with the theme written at the top, the steps written
one at a time, the clock on the wall), Temas (the numbered draw balls of 2018 as the list's spine), the topic
page (the study guide and the model lesson as magnet sheets, the model lesson's board drawn in its three areas),
Como funciona (the barema as a magnet sheet, the exam facts written on the board).

## 2. The skeleton

One `Board` per route, from `web/src/components/board/`:

| Primitive | What it is |
|---|---|
| `Board` | the root, `<article data-board>`: the board on the wall, a frame and the board surface |
| `BoardHeader` | the top of the board: the date line in the corner (as a teacher writes it), the title, and a row of `Written` facts |
| `Written` | a value the candidate (or the examiners) wrote: a label in type, the value in marker handwriting over a marker line; `ink="candidate" \| "panel"` |
| `Areas` | the board in two or three areas split by dashed marker lines (the legacy "quadro em três áreas"); one column on the phone |
| `Sheet` | a paper sheet held by a magnet: a document of the exam; it may carry a title and a foot |
| `Line` | a marker line drawn across the board between parts (a rule, not a box) |
| `Ledge` | the marker ledge at the foot of the board: instructions and secondary actions written as a sentence |

Forbidden in screens: `Card`, `CARD_CLASS` and any outer `rounded-xl border` box. Secondary information goes in
an area, on a sheet or on the ledge, never into a box beside the board. `Card` stays only as the class of a
floating surface (the confirmation dialog, the account menu, the navigation drawer). The admin's user list is a
tool and may keep a table, inside its board.

## 3. Meanings

| Colour or mark | Means | Never used for |
|---|---|---|
| marker blue (`--marker`) | what the candidate wrote or did: her values, the current place in the navigation, a done step's tick | the main action, decoration |
| red marker (`--red`) | the examiners' correction: an elimination, a failed criterion, an error that needs action now | a past result that needs no action, a destructive button at rest |
| green (`--go`) | the one main action of the screen, as a solid block | anything else; never two solid blocks on one screen |
| amber (`--time`) | the clock: the warning at 15 minutes and a time limit | emphasis |
| black marker (`--ink`) | everything the app prints | — |

Budgets: one solid green block per screen (a dialog counts as its own screen); red only for what is being
corrected now; links are underlined ink, not blue. Colour is never alone: a tick, a word or a circle goes with it.

## 4. Type

Faces from the legacy page, already chosen by the user: Bricolage Grotesque (display: titles and figures),
Atkinson Hyperlegible (interface and reading), Kalam (the handwritten layer). JetBrains Mono leaves: the clock
and scores use Bricolage with tabular figures, so the product has three families.

Sizes, as tokens: `small` 0.84 rem, `body` 1 rem, `heading` 1.25 rem, `title` clamp(1.7 rem, 4.5 vw, 2.4 rem),
`figure` clamp(2.6 rem, 10 vw, 4.4 rem). Figures that are compared (scores, minutes, counts) are tabular.

## 5. Themes

Light is a white board in a pale room, written in black, blue, red and green markers. Dark is the green slate
after hours, written in chalk: the board is lighter than the room, the inks are chalk tints, not neon.

## 6. Motion

A moderate amount: the material is **marker and eraser**. Every motion is one of four primitives in
`web/src/components/motion/`, timed by `--motion-*` tokens mirrored in `web/src/lib/motion.ts`:

| Primitive | The gesture | Where |
|---|---|---|
| `MarkerStroke` | a stroke drawn by a marker (SVG stroke dashes): a tick, a circle around a number, an underline | a step done, the drawn ball, the dominant figure's underline |
| `Wipe` | the eraser passing: the old content fades and slides a few pixels as the new one is written | a new draw replaces the theme, a step's result is cleared |
| `Snap` | a magnet sheet put on the board: a short settle in translate and rotate | a generated text or a result arrives |
| `RollingNumber` | the digits of the clock and of a score rolling to the new value | the clock, the final score |

Nothing loops except loading. Under `prefers-reduced-motion` each one is an instant swap. Sound stays off until
the candidate turns it on (the 15-minute beep already follows this).

## 7. Screens

| Screen | What it is in the concept | What changes in the layout |
|---|---|---|
| Simulado | the board of the exam itself | the drawn theme written in marker at the top as the dominant element; the five steps written one at a time (the open one in full, the others as one written line each with a tick); the clock on the wall as the figure of the lesson step |
| Treinos | a corner of the board for one part of the lesson | the part being drilled as the title, the clock as the figure, the panel's feedback in red/blue marker |
| Temas | the draw: ten numbered balls | each theme is a row whose number is a draw ball; the subject written in the header; "Ensaiar" the row's quiet action |
| Tópico (estudo, aula modelo) | magnet sheets handed out before the lesson | the study guide and the model lesson are sheets on the board; the model lesson's board is drawn in its three areas |
| Como funciona | the exam explained on the board | the exam facts as `Written` values ("20 min", "5 min", "3 examinadores") with "20 minutos" as the figure; the barema as a sheet |
| Primeiros passos | a checklist written on the board | seven steps with marker ticks; the next step as the dominant element |
| Histórico | the examiners' past score sheets | rows of rehearsals with the score as a tabular figure at the right; the best score as the dominant element |
| Entrar, Trocar senha | the room before the board | a narrow board with the brand and the form; no navigation |
| Minha conta, Usuários | the staff room (a tool) | a board with a table; the admin keeps its table |

## 8. Pilot and order

Primitives, tokens, icons, motion, shell and the guard tests first, in one commit. Pilot: Temas, the screen
every rehearsal starts from. Then, one commit each: Simulado; Treinos and Primeiros passos; Como funciona and
Histórico; the topic page; accounts and admin.

## 9. Guarantees

| Rule | Guarantee |
|---|---|
| One board per screen | `expectOneBoard()` in each whole-screen test; `web/tests/skeleton.test.ts` |
| No `Card` in screens | eslint `no-restricted-imports` (the skeleton group) and `web/tests/skeleton.test.ts` |
| Own icons, motion primitives, `--motion-*` tokens, one stylesheet per area | `web/tests/skeleton.test.ts` |
| Only compositor properties animate; reduced motion | `web/tests/keyframes.test.ts` |
| Craft floor (transitions, `100vw`, overflow, side stripes, capitals, dots, 16 px fields, layer scale, own dialog, native select, browser surfaces) | `web/tests/craft-floor.test.ts` |
| Focus outline solid, 2 px, in the focus token | `web/tests/focus-outline.test.ts` |
| Text pairs have contrast in both themes | `web/tests/styles/contrast.test.ts` |
| One solid green block per screen | the whole-screen tests that count `[data-variant="primary"]` |
| The top bar is at most 56 px on the phone | `web/e2e/mobile.spec.ts` |

## 10. Signature (the ceiling)

| # | Deliverable | This product |
|---|---|---|
| 1 | Concept | the whiteboard of the exam room, with markers, an eraser and magnets |
| 2 | Skeleton (root + primitives) | `Board`, `BoardHeader`, `Written`, `Areas`, `Sheet`, `Line`, `Ledge` |
| 3 | Dominant element, per screen | the drawn theme (Simulado), the clock (Treinos), the subject (Temas), "20 minutos" (Como funciona), the next step (Primeiros passos), the best score (Histórico), the topic's theme (Tópico) |
| 4 | Two layers of text | set type for what the app prints; Kalam marker for what the candidate and the examiners write |
| 5 | Signature objects (3–5, each with its meaning) | the wall clock (time of the lesson, covered when hidden), the draw balls (the 2018 theme number), the magnet sheet (a document of the exam), the marker tick (a step done), the examiners' score sheet (the barema result) |
| 6 | Motion material and its primitives | marker and eraser: `MarkerStroke`, `Wipe`, `Snap`, `RollingNumber` |
| 7 | Own icons | `web/src/components/icons/`: 24 px grid, 1.75 px round stroke, like a marker line |
| 8 | Navigation | a rail on the desktop in three groups (Preparar: Primeiros passos, Como funciona, Temas; Praticar: Simulado, Treinos; Você: Histórico, and the account), the person at its foot; on the phone a 52 px bar with a menu that opens the same groups in a drawer |
| 9 | Rows | number or ball, title, a muted second line of facts, the figure or the action at the right |
| 10 | Foot | the `Ledge` of each board: instructions and secondary actions in a sentence |
| 11 | Type sizes and where the display face goes | five tokens; Bricolage for titles, figures and the clock |
| 12 | Area stylesheets | `web/src/styles/<module>.css` for every module, plus `board.css`, `motion.css`, `shell.css` |
| 13 | Long tasks as steps | the Simulado and the plan wizard show one step open at a time; the others are one written line |
