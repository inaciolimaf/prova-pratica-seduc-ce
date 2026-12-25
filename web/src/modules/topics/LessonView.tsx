import type { ModelLesson } from "../../api/models";
import { Area, Areas, Handwritten, Line, Sheet } from "../../components/board";
import { Button } from "../../components/ui";
import { Part } from "./Sections";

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

/**
 * A model lesson on a blue magnet sheet: the cut, the plan, the minute-by-minute script (the minute is the mark of each
 * step), the board at the end in its three areas, and why it works.
 */
export function LessonView({ lesson, onUse }: { lesson: ModelLesson; onUse: () => void }) {
  return (
    <Sheet snap magnet="blue" aria-labelledby="lesson-title">
      <h2 id="lesson-title" tabIndex={-1} className="sheet-title">
        Aula modelo
      </h2>
      <div className="topic-reading">
        <Part title="Recorte">
          <p>{lesson.cut}</p>
        </Part>
        <Line />
        <Part title="Plano de aula">
          <dl className="topic-terms">
            {PLAN_LABELS.map(({ key, label }) => (
              <div key={key}>
                <dt className="font-bold">{label}</dt>
                <dd className="whitespace-pre-line">{lesson.plan[key]}</dd>
              </div>
            ))}
          </dl>
          <div>
            <Button variant="primary" onClick={onUse}>
              Usar este plano no simulado
            </Button>
          </div>
        </Part>
        <Line />
        <Part title="Roteiro minuto a minuto">
          <ol className="topic-script">
            {lesson.script.map((block) => (
              <li key={`${block.fromMin}-${block.toMin}`} className="lesson-step">
                <span className="lesson-minute">
                  {block.fromMin} a {block.toMin} min
                </span>
                <div className="min-w-0">
                  <p className="font-bold capitalize">{block.phase}</p>
                  <p>
                    <span className="font-bold">Fala: </span>
                    {block.say}
                  </p>
                  <p className="text-muted">
                    <span className="font-bold">No quadro: </span>
                    {block.board}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </Part>
        <Line />
        <Part title="O quadro no fim da aula">
          <Areas>
            {BOARD_AREAS.map(({ key, label }) => (
              <Area key={key} title={label}>
                <Handwritten as="p">{lesson.board[key]}</Handwritten>
              </Area>
            ))}
          </Areas>
        </Part>
        <Line />
        <Part title="Por que essa aula funciona">
          <ul className="list-disc pl-6">
            {lesson.whyItWorks.map((reason, index) => (
              <li key={index}>{reason}</li>
            ))}
          </ul>
        </Part>
      </div>
    </Sheet>
  );
}
