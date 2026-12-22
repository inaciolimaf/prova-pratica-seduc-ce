import { Note } from "../../components/ui";
import type { Evaluation } from "../../api/models";
import { formatNumber } from "../../lib/formatting";
import { TARGET_SCORE } from "../../lib/scoring";
import type { EvaluationSummary } from "./evaluation";

/** The score in the 2018 scale and the 2026 estimate, the breakdown, and the elimination alert. */
export function ResultScore({ evaluation, summary }: { evaluation: Evaluation; summary: EvaluationSummary }) {
  const gap = TARGET_SCORE - summary.score;
  const reason = evaluation.offTopic ? "a aula saiu do tema sorteado." : "nota abaixo de 12,5.";
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-end gap-5">
        <div>
          <div className="font-mono text-[3rem] leading-none font-bold">{formatNumber(summary.score, 2)}</div>
          <div className="text-[0.95rem] text-muted">de 25 (escala 2018)</div>
        </div>
        <div>
          <div className="font-mono text-[3rem] leading-none font-bold">
            {formatNumber(summary.estimate2026, 1)}
          </div>
          <div className="text-[0.95rem] text-muted">de 40 (estimativa 2026)</div>
        </div>
        <div className="text-[0.95rem] text-muted">
          <div>
            Pedagógica {formatNumber(summary.pedagogical, 2)}/7,5 · Específica{" "}
            {formatNumber(summary.specific, 2)}/17,5
          </div>
          <div>
            {summary.belowTarget
              ? `Abaixo da mediana de 2018 (21,3): faltam ${formatNumber(gap, 2)} pts`
              : "Acima da mediana de 2018 (21,3)"}
          </div>
        </div>
      </div>
      {summary.eliminated ? (
        <Note tone="red">
          <strong>Risco de eliminação:</strong> {evaluation.eliminationAlert || reason}
        </Note>
      ) : (
        evaluation.eliminationAlert && <Note>{evaluation.eliminationAlert}</Note>
      )}
      {evaluation.summary && <p className="max-w-[65ch] text-[1.05rem] text-muted">{evaluation.summary}</p>}
    </div>
  );
}
