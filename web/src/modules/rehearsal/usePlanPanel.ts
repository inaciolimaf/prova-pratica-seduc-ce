import { useState } from "react";
import { usePlanReview } from "./usePlanReview";

export type PlanMode = "free" | "help";

/**
 * The plan step's view (its mode and the wizard's question) and the panel's review. They live above the step, so that
 * closing the step, or running the lesson, loses nothing.
 */
export function usePlanPanel(context: Parameters<typeof usePlanReview>[0]) {
  const [mode, setMode] = useState<PlanMode>("free");
  const [wizardIndex, setWizardIndex] = useState(0);
  const review = usePlanReview(context);
  return { mode, setMode, wizardIndex, setWizardIndex, review };
}

export type PlanPanel = ReturnType<typeof usePlanPanel>;
