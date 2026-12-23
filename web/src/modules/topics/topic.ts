import type { TopicKind } from "../../api/models";
import { NOT_GENERATED, type TopicKey } from "../../api/training";
import { ApiError } from "../../api/client";
import type { Subject } from "../../api/models";

/** Route params are strings: a topic key needs a known kind and a whole-number index, or it is no topic. */
export function parseTopicKey(subject: string, kind: string, index: string): TopicKey | null {
  if (kind !== "t2018" && kind !== "p2026") return null;
  if (!/^\d+$/.test(index)) return null;
  return { subject, kind, index: Number(index) };
}

/** The label the rehearsal and the themes list use for a topic ("Tema 3 (2018)", "Tópico 5 do programa 2026"). */
export function themeLabelFor(kind: TopicKind, index: number): string {
  return kind === "t2018" ? `Tema ${index + 1} (2018)` : `Tópico ${index + 1} do programa 2026`;
}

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
