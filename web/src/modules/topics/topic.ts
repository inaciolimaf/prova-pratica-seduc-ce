import { NOT_GENERATED, type TopicKey } from "../../api/training";
import { ApiError } from "../../api/client";
import type { Subject } from "../../api/models";

export { parseTopicKey, themeLabelFor } from "../../lib/topicKeys";

/** The text of a topic in the catalogue, or null when the subject or the index does not exist. */
export function topicTextOf(subjects: Subject[], topic: TopicKey): string | null {
  const subject = subjects.find((item) => item.name === topic.subject);
  if (!subject) return null;
  const list = topic.kind === "t2018" ? subject.themes2018 : subject.syllabus2026;
  return list[topic.index] ?? null;
}

/** The API answers 404 with the kind `not-generated` when the guide has not been generated yet. */
export function isNotGenerated(error: unknown): boolean {
  return error instanceof ApiError && error.status === 404 && error.kind === NOT_GENERATED;
}

export const studyKey = (topic: TopicKey) =>
  ["topic", topic.subject, topic.kind, topic.index, "study"] as const;
export const lessonKey = (topic: TopicKey) =>
  ["topic", topic.subject, topic.kind, topic.index, "model-lesson"] as const;
