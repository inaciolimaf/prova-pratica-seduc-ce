import { useEffect, useRef, useState } from "react";
import { requestPlanReview } from "../../api/panel";
import { errorMessage } from "../../api/client";
import type { LessonContext } from "../../api/models";
import { plainText } from "../../lib/formatting";

export interface PlanReview {
  text: string;
  loading: boolean;
  error: string | null;
  review(): void;
}

/**
 * "Revisar o plano com a banca": the panel's answer streams in and the text grows as it arrives. A request still
 * running when the screen closes is cancelled.
 */
export function usePlanReview(context: () => LessonContext): PlanReview {
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const controller = useRef<AbortController | null>(null);

  useEffect(() => () => controller.current?.abort(), []);

  const review = () => {
    controller.current?.abort();
    const current = new AbortController();
    controller.current = current;
    setLoading(true);
    setError(null);
    setText("");
    requestPlanReview(context(), setText, current.signal)
      .catch((cause: unknown) => {
        if (current.signal.aborted) return;
        setError(errorMessage(cause));
      })
      .finally(() => {
        if (!current.signal.aborted) setLoading(false);
      });
  };

  return { text: plainText(text), loading, error, review };
}
