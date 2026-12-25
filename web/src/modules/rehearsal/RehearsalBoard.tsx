import { useEffect, type ReactNode } from "react";
import type { Subject } from "../../api/models";
import { Empty } from "../../components/States";
import { lessonContext } from "./context";
import { LessonStep } from "./LessonStep";
import { PlanStep } from "./PlanStep";
import { QuestionsStep } from "./QuestionsStep";
import { ResultStep } from "./ResultStep";
import { StepList } from "./StepList";
import { stepStatuses } from "./stepStatus";
import { nextStep, type RehearsalStepId } from "./steps";
import { ThemeDominant } from "./ThemeDominant";
import { ThemeFields } from "./ThemeStep";
import { useOpenStep } from "./useOpenStep";
import { usePlanPanel } from "./usePlanPanel";
import type { RehearsalSession } from "./useRehearsalSession";

/**
 * The body of the board once the subjects are loaded: the drawn theme as the dominant element, then the five steps,
 * one open at a time. The plan's view and review are held here, so closing the plan loses nothing.
 */
export function RehearsalBoard({ list, session }: { list: Subject[]; session: RehearsalSession }) {
  const { state, update, lesson } = session;
  const known = list.find((item) => item.name === state.subject);
  const first = list[0];
  // A subject saved in an older copy, or removed from the catalogue: the first one of the list takes its place.
  useEffect(() => {
    if (!known && first) update({ subject: first.name, themeLabel: "" });
  }, [known, first, update]);
  const current = known ?? first;
  const { open, toggle, pin } = useOpenStep(nextStep(state));
  const plan = usePlanPanel(() => lessonContext(state));
  if (!current) return <Empty title="Não há disciplinas cadastradas." />;

  const panels: Record<RehearsalStepId, ReactNode> = {
    theme: <ThemeFields subjects={list} current={current} session={session} />,
    plan: <PlanStep session={session} plan={plan} isOpen={open === "plan"} />,
    lesson: <LessonStep session={session} isOpen={open === "lesson"} />,
    questions: <QuestionsStep session={session} isOpen={open === "questions"} />,
    result: <ResultStep session={session} isOpen={open === "result"} />,
  };
  return (
    <>
      <ThemeDominant subject={current} session={session} primary={open === "theme"} />
      <StepList
        statuses={stepStatuses(state, lesson.running)}
        open={open}
        onToggle={toggle}
        onPin={pin}
        panels={panels}
      />
    </>
  );
}
