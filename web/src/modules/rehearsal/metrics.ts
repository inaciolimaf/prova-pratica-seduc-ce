import { currentRun } from "./transcript";

/** Words of filler speech counted locally (legacy list, in the order it is shown). */
export const FILLERS = [
  "né",
  "tipo",
  "então",
  "aí",
  "assim",
  "tá",
  "ok",
  "beleza",
  "entendeu",
  "sabe",
  "hum",
  "éé",
  "ahn",
];

/** Below this many seconds the speaking rate is not measured (a few words say nothing). */
const MIN_SECONDS_FOR_RATE = 30;

export interface LessonMetrics {
  words: number;
  wpm: number | null;
  fillers: [string, number][];
  fillerTotal: number;
}

/**
 * Counts from the transcript of the current run. Stamps do not count as words. The rate is words per minute,
 * from the lesson duration when it is known.
 */
export function computeMetrics(transcript: string, durationSec: number | null): LessonMetrics {
  const text = currentRun(transcript).replace(/\[\d{2}:\d{2}\]/g, " ");
  const words = text.match(/[\p{L}\p{N}']+/gu) ?? [];
  const wpm =
    durationSec !== null && durationSec > MIN_SECONDS_FOR_RATE
      ? Math.round(words.length / (durationSec / 60))
      : null;
  const tokens = text
    .toLowerCase()
    .replace(/[^\p{L}\s]/gu, " ")
    .split(/\s+/)
    .filter((token) => token !== "");
  const fillers = FILLERS.map((word): [string, number] => [word, tokens.filter((t) => t === word).length])
    .filter(([, count]) => count > 0)
    .sort((a, b) => b[1] - a[1]);
  return {
    words: words.length,
    wpm,
    fillers,
    fillerTotal: fillers.reduce((sum, [, count]) => sum + count, 0),
  };
}
