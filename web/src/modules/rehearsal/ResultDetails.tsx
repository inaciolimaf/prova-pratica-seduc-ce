import { Note } from "../../components/ui";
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
    <div className="grid grid-cols-[repeat(auto-fit,minmax(130px,1fr))] gap-2">
      {items.map(([value, label]) => (
        <div key={label} className="rounded-lg border border-line bg-bg p-2.5">
          <b className="block font-mono text-[1.25rem]">{value}</b>
          <span className="text-[0.8rem] text-muted">{label}</span>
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
        <Note tone="green">
          <strong>Foco do próximo ensaio:</strong> {evaluation.nextRehearsal}
        </Note>
      )}
      {evaluation.improvements.length > 0 && (
        <div className="flex flex-col gap-2">
          <h3 className="text-[1.05rem] font-semibold">O que corrigir</h3>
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
          <h3 className="text-[1.05rem] font-semibold">Pontos fortes</h3>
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
            <h3 className="text-[1.05rem] font-semibold">{title}</h3>
            <p>{text}</p>
          </div>
        ) : null,
      )}
      <p className="text-[0.86rem] text-muted">
        Estrutura — introdução: {evaluation.structure.introduction} · desenvolvimento:{" "}
        {evaluation.structure.development} · conclusão: {evaluation.structure.conclusion}
      </p>
    </div>
  );
}
