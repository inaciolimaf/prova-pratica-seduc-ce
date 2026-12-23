/**
 * The training endpoints of `specs/02-from-zero.md`: the calls. Their shapes are the generated ones (`types.ts`),
 * imported through `models.ts`.
 */
import { requestJson } from "./client";
import type {
  CuratedReference,
  DrillFeedback,
  DrillFeedbackRequest,
  DrillQuestion,
  LessonContext,
  ModelLesson,
  PlanStepRequest,
  PlanStepSuggestion,
  StudyGuide,
  TopicKind,
} from "./models";

/** The topic a page is about: the subject, the kind and the 0-based index in the catalogue. */
export interface TopicKey {
  subject: string;
  kind: TopicKind;
  index: number;
}

/** The error kind of a topic that nobody has generated yet (404). */
export const NOT_GENERATED = "not-generated";

const topicPath = (topic: TopicKey, suffix: string) =>
  `/api/topics/${encodeURIComponent(topic.subject)}/${topic.kind}/${topic.index}/${suffix}`;

/** The cached guide; rejects with `ApiError` kind `not-generated` (404) when nobody has generated it yet. */
export const fetchStudy = (topic: TopicKey) => requestJson<StudyGuide>(topicPath(topic, "study"));
export const generateStudy = (topic: TopicKey) =>
  requestJson<StudyGuide>(topicPath(topic, "study"), { method: "POST" });

export const fetchModelLesson = (topic: TopicKey) =>
  requestJson<ModelLesson>(topicPath(topic, "model-lesson"));
export const generateModelLesson = (topic: TopicKey) =>
  requestJson<ModelLesson>(topicPath(topic, "model-lesson"), { method: "POST" });

export const requestPlanStep = (body: PlanStepRequest) =>
  requestJson<PlanStepSuggestion>("/api/coach/plan-step", { body });

export const fetchSubjectReferences = (subject: string) =>
  requestJson<CuratedReference[]>(`/api/subjects/${encodeURIComponent(subject)}/references`);

export const requestDrillFeedback = (body: DrillFeedbackRequest) =>
  requestJson<DrillFeedback>("/api/panel/drill-feedback", { body });

export const requestDrillQuestion = (body: LessonContext) =>
  requestJson<DrillQuestion>("/api/panel/drill-question", { body });
