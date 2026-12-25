import { WallClock } from "../../components/board";
import { BEEP_AT_SEC, formatClock, LESSON_LIMIT_SEC } from "./timer";
import type { RehearsalSession } from "./useRehearsalSession";

/**
 * The clock of the lesson, the figure of its step. Covered while the lesson runs without it (as in the exam), the time
 * left otherwise, amber after 15 minutes, and the duration once the lesson has ended.
 */
export function LessonClock({ session }: { session: RehearsalSession }) {
  const { state, lesson } = session;
  if (lesson.running && !state.showTimer) return <WallClock text="" covered />;
  if (state.durationSec !== null && !lesson.running) {
    return <WallClock text={formatClock(state.durationSec)} label="Duração da aula" />;
  }
  const remaining = lesson.running ? LESSON_LIMIT_SEC - lesson.elapsedSec : LESSON_LIMIT_SEC;
  return (
    <WallClock text={formatClock(remaining)} warning={lesson.running && lesson.elapsedSec >= BEEP_AT_SEC} />
  );
}
