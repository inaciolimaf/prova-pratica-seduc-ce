import { useMutation } from "@tanstack/react-query";
import { requestQuestions } from "../../api/panel";
import { ApiError } from "../../api/client";
import { isSpeechSynthesisSupported, speak } from "../../lib/voice";
import { languageFor } from "../../lib/speech";
import type { QuestionSlot } from "../../lib/store";
import { MIN_TRANSCRIPT_FOR_QUESTIONS, questionsRequest } from "./context";
import { currentRun } from "./transcript";
import type { RehearsalSession } from "./useRehearsalSession";

const QUESTION_COUNT = 3;

/** The request of the panel's questions: they replace the old ones, start the 5-minute clock and are read aloud. */
export function useAskQuestions(session: RehearsalSession) {
  const { state, update, countdown, dictation, target, setTarget } = session;
  const ready = currentRun(state.transcript).trim().length >= MIN_TRANSCRIPT_FOR_QUESTIONS;
  const ask = useMutation({
    mutationFn: async () => {
      const questions = await requestQuestions(questionsRequest(state));
      if (questions.length === 0) throw new ApiError(502, undefined);
      return questions.slice(0, QUESTION_COUNT);
    },
    onSuccess: (questions) => {
      const slots: QuestionSlot[] = questions.map((item) => ({
        who: item.who,
        question: item.question,
        answer: "",
      }));
      // The answers are replaced: a dictation still running would write into a slot of the old questions.
      if (typeof target === "number") {
        dictation.stop();
        setTarget(null);
      }
      update({ questions: slots });
      countdown.start();
      const first = slots[0];
      if (first && isSpeechSynthesisSupported())
        speak(`${first.who}: ${first.question}`, languageFor(state.subject));
    },
  });
  return { state, countdown, ready, ask };
}
