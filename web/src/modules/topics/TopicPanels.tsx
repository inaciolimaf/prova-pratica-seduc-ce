import type { ModelLesson, StudyGuide } from "../../api/models";
import {
  fetchModelLesson,
  fetchStudy,
  generateModelLesson,
  generateStudy,
  type TopicKey,
} from "../../api/training";
import { Generated } from "./Generated";
import { LessonView } from "./LessonView";
import { StudyView } from "./StudyView";
import { lessonKey, studyKey } from "./topic";
import { useGenerated } from "./useGenerated";

export function StudyPanel({ topic }: { topic: TopicKey }) {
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

export function LessonPanel({ topic, onUse }: { topic: TopicKey; onUse: (lesson: ModelLesson) => void }) {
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
