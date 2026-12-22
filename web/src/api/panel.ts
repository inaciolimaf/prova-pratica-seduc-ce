import { requestJson, requestStream } from "./client";
import type {
  EvaluationRequest,
  LessonContext,
  PanelQuestion,
  PromptResponse,
  QuestionsRequest,
  Evaluation,
} from "./models";

/** The examining panel (`panel` module of the API). Every call reads the lesson the candidate typed. */
export const requestPlanReview = (
  body: LessonContext,
  onText: (text: string) => void,
  signal?: AbortSignal,
) => requestStream("/api/panel/plan-review", body, onText, signal);

export const requestQuestions = (body: QuestionsRequest) =>
  requestJson<PanelQuestion[]>("/api/panel/questions", { body });

export const requestEvaluation = (body: EvaluationRequest) =>
  requestJson<Evaluation>("/api/panel/evaluation", { body });

export const requestEvaluationPrompt = (body: EvaluationRequest) =>
  requestJson<PromptResponse>("/api/panel/evaluation-prompt", { body });
