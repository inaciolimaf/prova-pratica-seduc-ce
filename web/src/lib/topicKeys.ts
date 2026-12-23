import type { TopicKind } from "../api/models";
import type { TopicKey } from "../api/training";

/**
 * Route params are strings: a topic key needs a known kind and a plain whole number (`0`, `12`), so `007`, `-1` and
 * `1.5` are no topic: one lesson has one URL.
 */
export const TOPIC_INDEX_PATTERN = /^(0|[1-9]\d*)$/;

export function parseTopicKey(subject: string, kind: string, index: string): TopicKey | null {
  if (kind !== "t2018" && kind !== "p2026") return null;
  if (!TOPIC_INDEX_PATTERN.test(index)) return null;
  return { subject, kind, index: Number(index) };
}

/** The label the rehearsal and the themes list use for a topic ("Tema 3 (2018)", "Tópico 5 do programa 2026"). */
export function themeLabelFor(kind: TopicKind, index: number): string {
  return kind === "t2018" ? `Tema ${index + 1} (2018)` : `Tópico ${index + 1} do programa 2026`;
}

/** The topic of a topic page's path (`/temas/<subject>/<kind>/<index>`), or null for any other path. */
export function topicFromPath(pathname: string): TopicKey | null {
  const match = /^\/temas\/([^/]+)\/([^/]+)\/([^/]+)\/?$/.exec(pathname);
  if (!match) return null;
  let subject: string;
  try {
    subject = decodeURIComponent(match[1] ?? "");
  } catch {
    return null;
  }
  return parseTopicKey(subject, match[2] ?? "", match[3] ?? "");
}
