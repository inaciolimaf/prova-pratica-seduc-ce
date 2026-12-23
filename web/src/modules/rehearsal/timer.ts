/** Times of the practical exam (edital 033/2018 and 014/2026) and the clock text of the lesson. */

export const LESSON_LIMIT_SEC = 20 * 60;
export const BEEP_AT_SEC = 15 * 60;
export const QUESTIONS_LIMIT_SEC = 5 * 60;

const pad = (value: number): string => String(value).padStart(2, "0");

/** Seconds as `mm:ss`. Negative values read as zero. */
export function formatClock(seconds: number): string {
  const whole = Math.max(0, Math.floor(seconds));
  return `${pad(Math.floor(whole / 60))}:${pad(whole % 60)}`;
}

/** Whole seconds between two instants (`Date.now()` values), never negative. */
export function elapsedSince(startedAt: number, now: number): number {
  return Math.max(0, Math.floor((now - startedAt) / 1000));
}

export interface ClockInput {
  running: boolean;
  showTimer: boolean;
  elapsedSec: number;
  durationSec: number | null;
}

/**
 * What the clock shows. During the lesson it is hidden by default, as in the exam (no watch); when it is shown it
 * counts down from 20:00. After the lesson it shows how long it lasted.
 */
export function clockLabel({ running, showTimer, elapsedSec, durationSec }: ClockInput): {
  text: string;
  hidden: boolean;
} {
  if (running && !showTimer) {
    return { text: "Aula em andamento. Cronômetro escondido, como na prova.", hidden: true };
  }
  if (running) return { text: formatClock(LESSON_LIMIT_SEC - elapsedSec), hidden: false };
  if (durationSec !== null) return { text: `Duração: ${formatClock(durationSec)}`, hidden: true };
  return { text: formatClock(LESSON_LIMIT_SEC), hidden: false };
}

/** The notice when the lesson or a drill ran out of time (the clock ended it, not the candidate). */
export const TIME_OUT_NOTICE = "Tempo esgotado. Na prova, a banca interromperia aqui.";
