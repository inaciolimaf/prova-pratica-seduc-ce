import type { ModelLesson } from "../../api/models";
import type { TopicKey } from "../../api/training";
import { BoardBody, BoardHeader, Dominant, Ledge, Written } from "../../components/board";
import { Button } from "../../components/ui";
import { lessonReplacesWork, themeReplacesWork } from "../../lib/handoff";
import { loadState } from "../../lib/store";
import { LESSON_ASK, THEME_ASK, useHandover } from "../rehearsal";
import { LessonPanel, StudyPanel } from "./TopicPanels";
import { TopicViews } from "./TopicViews";
import { themeLabelFor } from "./topic";

const MEANING = {
  estudo:
    "A explicação: o essencial do tema, os conceitos, um exemplo do dia a dia, os erros comuns, as perguntas prováveis da banca e onde estudar.",
  aula: "A aula modelo: um recorte deste tema em 20 minutos, com o plano, o roteiro minuto a minuto e o quadro no fim.",
};

/** The body of one topic: the theme written in marker as the dominant element, then the view the URL names. */
export function TopicBody({ topic, text, view }: { topic: TopicKey; text: string; view: "estudo" | "aula" }) {
  const label = themeLabelFor(topic.kind, topic.index);
  const { handOver, dialog } = useHandover();
  const rehearse = () =>
    handOver(
      { subject: topic.subject, themeLabel: label, theme: text },
      themeReplacesWork(loadState(), text),
      THEME_ASK,
    );
  const useLesson = (lesson: ModelLesson) =>
    handOver(
      {
        subject: topic.subject,
        themeLabel: label,
        theme: text,
        cut: lesson.cut,
        plan: { ...lesson.plan },
      },
      lessonReplacesWork(loadState()),
      LESSON_ASK,
    );
  return (
    <>
      <BoardHeader
        dateline="Prova prática SEDUC-CE 2026, estudo do tema"
        title={text}
        facts={
          <>
            <Written label="Disciplina" ink="print">
              {topic.subject}
            </Written>
            <Written label="Referência" ink="print">
              {label}
            </Written>
          </>
        }
      />
      <BoardBody>
        <Dominant figure={text} meaning={MEANING[view]} hand>
          {/* Outline, not solid: the one solid action of the view is the one that generates the text below. */}
          <div>
            <Button onClick={rehearse}>Ensaiar este tema</Button>
          </div>
        </Dominant>
        <TopicViews topic={topic} view={view} />
        {view === "aula" ? <LessonPanel topic={topic} onUse={useLesson} /> : <StudyPanel topic={topic} />}
      </BoardBody>
      <Ledge>
        A explicação e a aula modelo são escritas pela IA na primeira vez que alguém pede, e ficam salvas.
        Para treinar de verdade, use o Simulado.
      </Ledge>
      {dialog}
    </>
  );
}
