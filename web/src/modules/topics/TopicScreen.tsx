import { useQuery } from "@tanstack/react-query";
import { getRouteApi, Link } from "@tanstack/react-router";
import type { ModelLesson, StudyGuide } from "../../api/models";
import {
  generateModelLesson,
  generateStudy,
  fetchModelLesson,
  fetchStudy,
  TopicKey,
} from "../../api/training";
import { fetchSubjects, subjectsKey } from "../../api/catalog";
import { Empty, Loading, QueryView } from "../../components/States";
import { Button, buttonClass } from "../../components/ui";
import { lessonReplacesWork, themeReplacesWork } from "../../lib/handoff";
import { loadState } from "../../lib/store";
import { LESSON_ASK, THEME_ASK, useHandover } from "../rehearsal";
import { Generated } from "./Generated";
import { LessonView } from "./LessonView";
import { StudyView } from "./StudyView";
import { lessonKey, parseTopicKey, studyKey, themeLabelFor, topicTextOf } from "./topic";
import { useGenerated } from "./useGenerated";

const route = getRouteApi("/temas/$subject/$kind/$index");

const SELECTED_TAB = "shadow-[inset_0_-3px_0_0_var(--ink)]";

/** "Estudar" and "Aula modelo" of one topic: the URL names the topic, `?view=` names the tab. */
export function TopicScreen() {
  const params = route.useParams();
  const { view } = route.useSearch();
  const key = parseTopicKey(params.subject, params.kind, params.index);
  const subjects = useQuery({ queryKey: subjectsKey, queryFn: fetchSubjects });
  return (
    <div className="flex flex-col gap-4">
      <Link
        to="/temas"
        className="inline-flex min-h-11 w-fit items-center text-[0.92rem] font-bold text-muted hover:text-ink"
      >
        Voltar aos temas
      </Link>
      <QueryView query={subjects} loading={<Loading text="Carregando o tema…" />}>
        {(list) => {
          const text = key ? topicTextOf(list, key) : null;
          if (!key || text === null) {
            return (
              <>
                <h1 className="text-[clamp(1.5rem,4vw,2rem)] font-extrabold">Tema não encontrado</h1>
                <Empty title="Este tema não existe no banco de temas." />
              </>
            );
          }
          return <TopicBody topic={key} text={text} view={view} />;
        }}
      </QueryView>
    </div>
  );
}

function TopicBody({ topic, text, view }: { topic: TopicKey; text: string; view: "estudo" | "aula" }) {
  const label = themeLabelFor(topic.kind, topic.index);
  const params = { subject: topic.subject, kind: topic.kind, index: String(topic.index) };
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
      <p className="text-[0.95rem] text-muted">
        {topic.subject}, {label.toLowerCase()}
      </p>
      <h1 className="text-[clamp(1.5rem,4vw,2.2rem)] font-extrabold tracking-tight">{text}</h1>
      <div className="flex flex-wrap gap-2.5">
        {/* Outline, not solid: the screen's one solid action is the one that generates the text below. */}
        <Button onClick={rehearse}>Ensaiar este tema</Button>
      </div>
      <nav aria-label="Estudo do tema" className="flex flex-wrap gap-2">
        {(["estudo", "aula"] as const).map((option) => (
          <Link
            key={option}
            to="/temas/$subject/$kind/$index"
            params={params}
            search={{ view: option }}
            aria-current={view === option ? "page" : undefined}
            // The selected tab is marked by an ink rule under it, not by a fill: a fill means "press me".
            className={buttonClass("outline", view === option ? SELECTED_TAB : "")}
          >
            {option === "estudo" ? "Estudo" : "Aula modelo"}
          </Link>
        ))}
      </nav>
      {view === "aula" ? <LessonPanel topic={topic} onUse={useLesson} /> : <StudyPanel topic={topic} />}
      {dialog}
    </>
  );
}

function StudyPanel({ topic }: { topic: TopicKey }) {
  const { query, mutation, pending } = useGenerated<StudyGuide>(
    studyKey(topic),
    () => fetchStudy(topic),
    () => generateStudy(topic),
  );
  return (
    <Generated
      query={query}
      mutation={mutation}
      pending={pending}
      buttonLabel="Gerar explicação"
      explanation="A explicação traz o essencial do tema, conceitos, um exemplo do dia a dia, erros comuns, perguntas prováveis e onde estudar. Depois de gerada, fica salva: não precisa gerar de novo."
    >
      {(guide) => <StudyView guide={guide} />}
    </Generated>
  );
}

function LessonPanel({ topic, onUse }: { topic: TopicKey; onUse: (lesson: ModelLesson) => void }) {
  const { query, mutation, pending } = useGenerated<ModelLesson>(
    lessonKey(topic),
    () => fetchModelLesson(topic),
    () => generateModelLesson(topic),
  );
  return (
    <Generated
      query={query}
      mutation={mutation}
      pending={pending}
      buttonLabel="Gerar aula modelo"
      explanation="A aula modelo mostra um recorte do tema em 20 minutos, com o plano, a fala de cada momento, o quadro no fim e por que cada escolha pesa na nota."
    >
      {(lesson) => <LessonView lesson={lesson} onUse={() => onUse(lesson)} />}
    </Generated>
  );
}
