import type { ModelLesson } from "../../api/models";
import { Button } from "../../components/ui";
import { Section } from "./Sections";

const PLAN_LABELS: { key: keyof ModelLesson["plan"]; label: string }[] = [
  { key: "objectives", label: "Objetivos" },
  { key: "content", label: "Conteúdo programático" },
  { key: "methodology", label: "Metodologia e recursos" },
  { key: "assessment", label: "Avaliação" },
  { key: "references", label: "Indicações bibliográficas" },
];

const BOARD_AREAS: { key: keyof ModelLesson["board"]; label: string }[] = [
  { key: "left", label: "Esquerda" },
  { key: "center", label: "Centro" },
  { key: "right", label: "Direita" },
];

/** A model lesson: the cut, the plan, the minute-by-minute script, the board at the end and why it works. */
export function LessonView({ lesson, onUse }: { lesson: ModelLesson; onUse: () => void }) {
  return (
    <div className="flex flex-col gap-4">
      <Section title="Recorte">
        <p className="leading-relaxed">{lesson.cut}</p>
      </Section>
      <Section title="Plano de aula">
        <dl className="flex flex-col gap-3">
          {PLAN_LABELS.map(({ key, label }) => (
            <div key={key}>
              <dt className="font-bold">{label}</dt>
              <dd className="whitespace-pre-line text-muted">{lesson.plan[key]}</dd>
            </div>
          ))}
        </dl>
        <div>
          <Button variant="primary" onClick={onUse}>
            Usar este plano no simulado
          </Button>
        </div>
      </Section>
      <Section title="Roteiro minuto a minuto">
        <ol className="flex flex-col gap-3">
          {lesson.script.map((block) => (
            <li key={`${block.fromMin}-${block.toMin}`} className="border-l-4 border-marker pl-3">
              <p className="font-bold">
                {block.fromMin} a {block.toMin} min · <span className="capitalize">{block.phase}</span>
              </p>
              <p>
                <span className="font-bold">Fala: </span>
                {block.say}
              </p>
              <p className="text-muted">
                <span className="font-bold">No quadro: </span>
                {block.board}
              </p>
            </li>
          ))}
        </ol>
      </Section>
      <Section title="O quadro no fim da aula">
        <div className="grid gap-3 sm:grid-cols-3">
          {BOARD_AREAS.map(({ key, label }) => (
            <div key={key} className="rounded-lg border border-line p-3">
              <p className="text-[0.8rem] font-bold tracking-wider text-muted uppercase">{label}</p>
              <p className="font-hand text-[1.05rem]">{lesson.board[key]}</p>
            </div>
          ))}
        </div>
      </Section>
      <Section title="Por que essa aula funciona">
        <ul className="list-disc pl-6">
          {lesson.whyItWorks.map((reason, index) => (
            <li key={index}>{reason}</li>
          ))}
        </ul>
      </Section>
    </div>
  );
}
