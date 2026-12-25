import { RollingNumber } from "../../components/motion";
import { AlertIcon } from "../../components/icons";
import type { Evaluation } from "../../api/models";
import { formatNumber } from "../../lib/formatting";
import { TARGET_SCORE } from "../../lib/scoring";
import type { EvaluationSummary } from "./evaluation";

/** The total in the 2018 scale and the 2026 estimate, the breakdown, and the elimination in red with its words. */
export function ResultScore({ evaluation, summary }: { evaluation: Evaluation; summary: EvaluationSummary }) {
  const gap = TARGET_SCORE - summary.score;
  const reason = evaluation.offTopic ? "a aula saiu do tema sorteado." : "nota abaixo de 12,5.";
  return (
    <div className="flex flex-col gap-3">
      <div className="score-figures">
        <div>
          <span className="score-figure">
            <RollingNumber value={formatNumber(summary.score, 2)} />
          </span>
          <span className="score-unit">de 25 (escala 2018)</span>
        </div>
        <div>
          <span className="score-figure">
            <RollingNumber value={formatNumber(summary.estimate2026, 1)} />
          </span>
          <span className="score-unit">de 40 (estimativa 2026)</span>
        </div>
        <div className="text-body text-muted">
          <div>
            Pedagógica {formatNumber(summary.pedagogical, 2)}/7,5; Específica{" "}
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
        <p className="error-line">
          <AlertIcon className="size-5 shrink-0" />
          <span>
            <strong>Risco de eliminação:</strong> {evaluation.eliminationAlert || reason}
          </span>
        </p>
      ) : (
        evaluation.eliminationAlert && <p className="text-body">{evaluation.eliminationAlert}</p>
      )}
      {evaluation.summary && <p className="max-w-[65ch] text-body text-muted">{evaluation.summary}</p>}
    </div>
  );
}
