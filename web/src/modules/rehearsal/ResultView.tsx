import type { Evaluation } from "../../api/models";
import type { LessonMetrics } from "./metrics";
import { summarize } from "./evaluation";
import { AspectList } from "./AspectList";
import { FeedbackLists, MeasuresGrid } from "./ResultDetails";
import { ResultScore } from "./ResultScore";
import { PEDAGOGICAL_MAX, SPECIFIC_MAX } from "./evaluation";

/** The whole evaluation of the panel, in the order of the legacy result. */
export function ResultView({
  evaluation,
  metrics,
  durationSec,
}: {
  evaluation: Evaluation;
  metrics: LessonMetrics;
  durationSec: number | null;
}) {
  return (
    <section aria-label="Resultado da avaliação" className="flex flex-col gap-5 border-t border-line pt-4">
      <ResultScore evaluation={evaluation} summary={summarize(evaluation)} />
      <MeasuresGrid metrics={metrics} durationSec={durationSec} />
      <FeedbackLists evaluation={evaluation} />
      <AspectList
        title="Avaliação Pedagógica (pedagogo)"
        grades={evaluation.pedagogical}
        max={PEDAGOGICAL_MAX}
      />
      <AspectList
        title="Avaliação Específica · examinador 1"
        grades={evaluation.specific1}
        max={SPECIFIC_MAX}
      />
      {evaluation.specific2.length > 0 && (
        <AspectList
          title="Avaliação Específica · examinador 2"
          grades={evaluation.specific2}
          max={SPECIFIC_MAX}
        />
      )}
    </section>
  );
}
