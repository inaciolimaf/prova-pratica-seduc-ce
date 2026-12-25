import { useState } from "react";
import type { RehearsalStepId } from "./steps";

/**
 * Which step is open: the next one by default. The candidate may open any step, or close the open one, and that
 * choice stands until she makes another. Writing inside a step pins it (`pin`): the next step never replaces the one
 * she is typing in, even when her words make another one the next. Only one step is open at a time.
 */
export function useOpenStep(next: RehearsalStepId | null) {
  const [choice, setChoice] = useState<RehearsalStepId | null | undefined>(undefined);
  const open = choice === undefined ? next : choice;
  const toggle = (step: RehearsalStepId) => setChoice(open === step ? null : step);
  const pin = (step: RehearsalStepId) => setChoice(step);
  return { open, toggle, pin };
}
