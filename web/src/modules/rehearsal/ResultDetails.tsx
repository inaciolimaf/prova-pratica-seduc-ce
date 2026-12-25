import type { Evaluation } from "../../api/models";
import type { LessonMetrics } from "./metrics";
import { formatClock, LESSON_LIMIT_SEC } from "./timer";

/** The local measures: time, words, rate and filler words (counted in the browser, never sent for a score). */
export function MeasuresGrid({
  metrics,
  durationSec,
}: {
  metrics: LessonMetrics;
  durationSec: number | null;
}) {
  const fillers = metrics.fillers
    .slice(0, 3)
    .map(([word, count]) => `${word} ${count}`)
    .join(", ");
  const items: [string, string][] = [
    [
      durationSec === null ? "—" : formatClock(durationSec),
      `duração (limite ${formatClock(LESSON_LIMIT_SEC)})`,
    ],
    [String(metrics.words), "palavras faladas"],
    [metrics.wpm === null ? "—" : String(metrics.wpm), "palavras/min (ideal 110–150)"],
    [String(metrics.fillerTotal), `vícios: ${fillers || "nenhum"}`],
  ];
  return (
    <div className="measures">
      {items.map(([value, label]) => (
        <div key={label} className="measure">
          <b className="measure-value">{value}</b>
          <span className="measure-label">{label}</span>
        </div>
      ))}
    </div>
  );
}

/** What to fix, what is strong, and the notes on time, board and questioning. */
export function FeedbackLists({ evaluation }: { evaluation: Evaluation }) {
  const sections: [string, string][] = [
    ["Uso do tempo", evaluation.time],
    ["Quadro", evaluation.board],
    ["Arguição", evaluation.questioning],
  ];
  return (
    <div className="flex flex-col gap-4">
      {evaluation.nextRehearsal && (
        <p className="next-focus">
          <strong>Foco do próximo ensaio:</strong> {evaluation.nextRehearsal}
        </p>
      )}
      {evaluation.improvements.length > 0 && (
        <div className="flex flex-col gap-2">
          <h3 className="text-heading font-bold">O que corrigir</h3>
          <ul className="flex flex-col gap-1.5 pl-5">
            {evaluation.improvements.slice(0, 6).map((item, index) => (
              <li key={`${index}-${item.problem}`}>
                <strong>{item.problem} </strong>
                {item.fix}
              </li>
            ))}
          </ul>
        </div>
      )}
      {evaluation.strengths.length > 0 && (
        <div className="flex flex-col gap-2">
          <h3 className="text-heading font-bold">Pontos fortes</h3>
          <ul className="flex flex-col gap-1.5 pl-5">
            {evaluation.strengths.slice(0, 5).map((item, index) => (
              <li key={`${index}-${item}`}>{item}</li>
            ))}
          </ul>
        </div>
      )}
      {sections.map(([title, text]) =>
        text ? (
          <div key={title} className="flex flex-col gap-1">
            <h3 className="text-heading font-bold">{title}</h3>
            <p>{text}</p>
          </div>
        ) : null,
      )}
      <p className="text-small text-muted">
        Estrutura (introdução: {evaluation.structure.introduction}; desenvolvimento:{" "}
        {evaluation.structure.development}; conclusão: {evaluation.structure.conclusion})
      </p>
    </div>
  );
}
