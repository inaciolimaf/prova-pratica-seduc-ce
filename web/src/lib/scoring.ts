/** The marks of the edital (2018 scale, 25 points) shared by the rehearsal and the history. */
export const FULL_SCORE = 25;
/** Below this the candidate is eliminated (edital 033/2018). */
export const PASS_SCORE = 12.5;
/** The median of 2018: the mark a rehearsal is compared with. */
export const TARGET_SCORE = 21.3;

/** The tone of a score: at or above the 2018 median good, from the pass mark to it neutral, below it red. */
export function scoreTone(score: number): "good" | "mid" | "low" {
  if (score >= TARGET_SCORE) return "good";
  if (score >= PASS_SCORE) return "mid";
  return "low";
}
