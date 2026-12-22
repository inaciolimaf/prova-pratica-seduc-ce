import { useCallback, useEffect, useRef, useState } from "react";
import { beep } from "../../lib/sound";
import { BEEP_AT_SEC, elapsedSince, LESSON_LIMIT_SEC } from "./timer";

export interface LessonTimerOptions {
  /** Beeps once at 15 minutes when the candidate asked for it. */
  beep15: boolean;
  /** Called when the lesson ends: by the candidate, or by the 20-minute limit (`timedOut`). */
  onFinish: (durationSec: number, timedOut: boolean) => void;
}

export interface LessonTimer {
  running: boolean;
  elapsedSec: number;
  start(): void;
  finish(timedOut?: boolean): void;
}

/** The 20-minute lesson: a clock from `Date.now()` (it survives a slow tab), a beep, and the time out. */
export function useLessonTimer({ beep15, onFinish }: LessonTimerOptions): LessonTimer {
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const startRef = useRef<number | null>(null);
  const beepedRef = useRef(false);
  const latest = useRef({ beep15, onFinish });
  useEffect(() => {
    latest.current = { beep15, onFinish };
  });

  const running = startedAt !== null;
  const elapsedSec = running ? elapsedSince(startedAt, now) : 0;

  useEffect(() => {
    if (startedAt === null) return undefined;
    const id = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(id);
  }, [startedAt]);

  const finish = useCallback((timedOut = false) => {
    if (startRef.current === null) return;
    const durationSec = Math.min(elapsedSince(startRef.current, Date.now()), LESSON_LIMIT_SEC);
    startRef.current = null;
    setStartedAt(null);
    if (timedOut) beep(440, 600);
    latest.current.onFinish(durationSec, timedOut);
  }, []);

  useEffect(() => {
    if (!running) return;
    if (latest.current.beep15 && !beepedRef.current && elapsedSec >= BEEP_AT_SEC) {
      beepedRef.current = true;
      beep(660, 250);
    }
    if (elapsedSec >= LESSON_LIMIT_SEC) finish(true);
  }, [running, elapsedSec, finish]);

  const start = useCallback(() => {
    const instant = Date.now();
    beepedRef.current = false;
    startRef.current = instant;
    setNow(instant);
    setStartedAt(instant);
  }, []);

  return { running, elapsedSec, start, finish };
}
