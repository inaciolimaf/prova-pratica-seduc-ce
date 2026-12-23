# Glossary

Product terms (Portuguese, what the user reads) → names in code (English).

| Produto (pt-BR) | Code | Meaning |
|---|---|---|
| Prova prática (aula) | practical exam | 2nd stage of the exam: a 20-minute lesson + 5 minutes of questions |
| Ensaio | rehearsal | one practice run of the lesson in the tool |
| Banca / banca examinadora | panel | the 3 examiners: 1 pedagogue + 2 subject teachers |
| Banca IA | AI panel (`panel` module) | the model playing the panel |
| Pedagogo | pedagogue | examiner who grades the pedagogical part (30%) |
| Professor da área | subject examiner | each of the 2 examiners of the specific part (70%) |
| Avaliação pedagógica | pedagogical (grades) | 5 aspects a–e, 0–1.5 each |
| Avaliação específica | specific (grades) | 5 aspects a–e, 0–3.5 each, per subject examiner |
| Barema | rubric | the grading criteria text |
| Disciplina | subject | e.g. Matemática, Língua Portuguesa |
| Tema sorteado | drawn theme | theme drawn 48 h before the lesson |
| Temas de 2018 | themes2018 | the 10 official themes per subject in 2018 |
| Programa de 2026 | syllabus2026 | topics of the 2026 specific-knowledge syllabus |
| Recorte | cut | the part of the theme that fits in 20 minutes |
| Plano de aula | lesson plan (`plan`) | objectives, content, methodology, assessment, references |
| Objetivos | objectives | |
| Conteúdo programático | content | |
| Metodologia e recursos | methodology | |
| Avaliação (da aprendizagem) | assessment | how the lesson checks learning |
| Indicações bibliográficas | references | |
| Transcrição | transcript | dictated text of the lesson |
| Arguição | questioning | the 5 minutes of questions after the lesson |
| Vícios de linguagem | fillers | "né", "tipo", "aí"… counted locally |
| Quadro (branco) | board | the whiteboard |
| Histórico | history | past rehearsals saved in the browser |
| Como funciona | guide | the explanatory page |
| Eliminação / alerta de eliminação | elimination alert | off-topic lesson, missing plan, score < 12.5 |
| Estudar o tema | study guide (`study` module, `GuideDto`) | the explanation of a theme for someone who knows nothing: essentials, key concepts, an example, mistakes, likely questions |
| Aula modelo | model lesson (`study` module, `LessonDto`) | a complete 20-minute lesson on the theme: cut, plan, minute-by-minute script, board, why it works |
| Montar com ajuda | plan wizard / coach (`coach` module, `PlanStepDto`) | one suggestion per plan field, with reasons and alternatives |
| Treinos | drills (`panel` module: `drill-feedback`, `drill-question`) | short practice of one part of the lesson (intro, concept, closing, answer) with feedback |
| Primeiros passos | starting path (frontend only: `/comecar`) | the ordered first steps of someone who never taught |
| Referências curadas | curated references (`data/references.json`, `ReferenceDto`) | the only citations the generated material may use: an id and its citation |
| Tema (de 2018 ou do programa de 2026) | topic (`TopicDto`: `subject`, `kind`, `index`) | one theme or syllabus topic, addressed by its list and position |
| Entrar (entrada) | sign in (`auth` module, `POST /api/auth/login`, `LoginBody`) | e-mail and password; the session starts here |
| Sair | sign out (`POST /api/auth/logout`) | ends this device's session on the server |
| Usuário | user (`User`, `Role.USER`) | a person who uses the app; created by the administrator |
| Administrador | administrator (`Role.ADMIN`, `admin_routes`) | registers the users and resets their passwords; signs in like any user |
| Conta | account (`users` table, `accounts` module) | the record of a user: name, e-mail, role, activity |
| Sessão | session (`sessions` table, cookie `ensaio_session`) | a signed-in device; expires 30 days after its last use |
| Trocar senha | forced password change (`must_change_password`, screen `/trocar-senha`) | the first thing a user does after a new account or a reset |
| Conta da usuária / Conta (página) | account page (`/conta`) | where the user changes his own password |
| Muitas tentativas | attempt limit (`auth/too-many-attempts`, 429 with `Retry-After`) | five wrong passwords for one e-mail from one address block it for 15 minutes |
| Usuários (tela do administrador) | admin users screen (`/admin/usuarios`) | list, create, deactivate, change role, reset the password |
