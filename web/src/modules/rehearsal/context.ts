import type { EvaluationRequest, LessonContext, QuestionsRequest } from "../../api/models";
import { computeMetrics, type LessonMetrics } from "./metrics";
import { currentRun } from "./transcript";
import type { RehearsalState } from "../../lib/store";

/** The most text the panel reads: the end of a long transcript (legacy 30 000 and 60 000 characters). */
export const QUESTIONS_TRANSCRIPT_CHARS = 30_000;
export const EVALUATION_TRANSCRIPT_CHARS = 60_000;
/** A transcript shorter than this has no questions to ask (legacy: 200 characters). */
export const MIN_TRANSCRIPT_FOR_QUESTIONS = 200;
/** A lesson shorter than this cannot be evaluated (legacy: 120 words). */
export const MIN_WORDS_TO_EVALUATE = 120;

export function lessonContext(state: RehearsalState): LessonContext {
  return {
    subject: state.subject,
    themeLabel: state.themeLabel,
    theme: state.theme,
    cut: state.cut,
    plan: { ...state.plan },
  };
}

export function questionsRequest(state: RehearsalState): QuestionsRequest {
  // The questions are about this lesson, not the earlier ones of the same copy (the evaluation reads the same run).
  return {
    ...lessonContext(state),
    transcript: currentRun(state.transcript).trim().slice(-QUESTIONS_TRANSCRIPT_CHARS),
  };
}

export function metricsOf(state: RehearsalState): LessonMetrics {
  return computeMetrics(state.transcript, state.durationSec);
}

/** The body of the evaluation and of the prompt for another AI: the same facts, read by the panel. */
export function evaluationRequest(state: RehearsalState): EvaluationRequest {
  const metrics = metricsOf(state);
  return {
    ...lessonContext(state),
    transcript: currentRun(state.transcript).trim().slice(-EVALUATION_TRANSCRIPT_CHARS),
    durationSec: state.durationSec ?? 0,
    metrics: { words: metrics.words, wpm: metrics.wpm, fillers: metrics.fillers },
    questions: state.questions.map((slot) => ({
      who: slot.who,
      question: slot.question,
      answer: slot.answer,
    })),
  };
}
