/**
 * Names for the API's shapes, read from the generated `types.ts` (`npm run types`). The app imports from here,
 * so a renamed schema is one edit in this file.
 */
import type { components } from "./types";

type Schemas = components["schemas"];

export type Subject = Schemas["SubjectDto"];
export type Stats2018Row = Schemas["Stat2018Dto"];
export type Plan = Schemas["Plan"];
export type LessonContext = Schemas["LessonContext"];
export type PanelQuestion = Schemas["QuestionDto"];
export type QuestionsRequest = Schemas["QuestionsRequest"];
export type AnsweredQuestion = Schemas["QuestionAnswer"];
export type EvaluationMetrics = Schemas["Metrics"];
export type EvaluationRequest = Schemas["EvaluationRequest"];
export type PromptResponse = Schemas["PromptDto"];
export type AspectGrade = Schemas["GradeDto"];
export type Improvement = Schemas["ImprovementDto"];
/** The score is the server's: `score` (0 to 25), with `pedagogicalTotal` and `specificTotal` beside it. */
export type Evaluation = Schemas["EvaluationDto"];

/** A problem answer (RFC 9457) as the API sends it: `detail` is the Portuguese text to show. */
export interface ProblemDetails {
  type?: string;
  title?: string;
  status?: number;
  detail?: string;
}
