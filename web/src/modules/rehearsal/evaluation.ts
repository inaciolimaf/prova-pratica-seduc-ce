import type { Evaluation } from "../../api/models";
import { TARGET_SCORE } from "../../lib/scoring";
import type { HistoryEntry, RehearsalState } from "../../lib/store";

export const PEDAGOGICAL_MAX = 1.5;
export const SPECIFIC_MAX = 3.5;
/** The 2026 estimate: the 25-point score scaled to 40 points (legacy "estimativa 2026"). */
export const SCALE_2026 = 1.6;

/** A grade inside its range, two decimals: the panel never gives more than the aspect is worth. */
export function clampGrade(value: number, max: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.round(Math.max(0, Math.min(max, value)) * 100) / 100;
}

export interface EvaluationSummary {
  score: number;
  pedagogical: number;
  specific: number;
  estimate2026: number;
  eliminated: boolean;
  belowTarget: boolean;
}

/**
 * What the result screen shows. Score, totals and the elimination come from the server, as it sent them: the
 * screen only scales the score to the 2026 estimate and compares it with the 2018 median.
 */
export function summarize(evaluation: Evaluation): EvaluationSummary {
  return {
    score: evaluation.score,
    pedagogical: evaluation.pedagogicalTotal,
    specific: evaluation.specificTotal,
    estimate2026: evaluation.score * SCALE_2026,
    eliminated: evaluation.eliminated,
    belowTarget: evaluation.score < TARGET_SCORE,
  };
}

/** The line the history keeps for an evaluated rehearsal (the theme and the focus are cut to fit). */
export function historyEntry(state: RehearsalState, evaluation: Evaluation, when: Date): HistoryEntry {
  const summary = summarize(evaluation);
  return {
    when: when.toISOString(),
    subject: state.subject,
    theme: state.theme.trim().slice(0, 140),
    score: Math.round(summary.score * 100) / 100,
    pedagogical: Math.round(summary.pedagogical * 100) / 100,
    specific: Math.round(summary.specific * 100) / 100,
    focus: evaluation.nextRehearsal.slice(0, 240),
  };
}
