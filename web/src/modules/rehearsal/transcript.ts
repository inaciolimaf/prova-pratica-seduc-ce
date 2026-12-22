import { formatClock } from "./timer";

/** Marks where a new rehearsal starts in the same transcript (legacy "--- novo ensaio ---"). */
export const RUN_SEPARATOR = "--- novo ensaio ---";
/** A `[mm:ss]` stamp is written when at least this many seconds passed since the last one. */
export const STAMP_EVERY_SEC = 25;

const STAMP = /\[(\d{2}):(\d{2})\]/g;

/** The transcript of the rehearsal in progress: everything after the last separator. */
export function currentRun(transcript: string): string {
  const parts = transcript.split(RUN_SEPARATOR);
  return parts[parts.length - 1] ?? "";
}

/** A new run keeps the earlier ones and starts after a separator. An empty transcript starts plain. */
export function startRun(transcript: string): string {
  return transcript.trim() === "" ? transcript : `${transcript}\n\n${RUN_SEPARATOR}\n`;
}

/** The last stamp of the current run, in seconds; `null` when the run has none yet. */
export function lastStampSec(transcript: string): number | null {
  const run = currentRun(transcript);
  let last: number | null = null;
  for (const match of run.matchAll(STAMP)) {
    last = Number(match[1]) * 60 + Number(match[2]);
  }
  return last;
}

/**
 * Adds a dictated phrase. During the lesson (`elapsedSec` set) a stamp opens a new line each time the stamp is
 * due, as the legacy did; outside it the phrase is simply appended, with a space between phrases.
 */
export function appendDictated(transcript: string, text: string, elapsedSec: number | null): string {
  const phrase = text.trim();
  if (phrase === "") return transcript;
  const last = lastStampSec(transcript);
  const due = elapsedSec !== null && (last === null || elapsedSec - last >= STAMP_EVERY_SEC);
  if (due) {
    const separator = transcript === "" ? "" : "\n";
    return `${transcript}${separator}[${formatClock(elapsedSec)}] ${phrase}`;
  }
  const separator = transcript === "" || /\s$/.test(transcript) ? "" : " ";
  return `${transcript}${separator}${phrase}`;
}
