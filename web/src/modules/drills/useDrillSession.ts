import { useEffect, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import type { DrillFeedback, DrillId } from "../../api/models";
import { requestDrillFeedback, requestDrillQuestion } from "../../api/training";
import { languageFor } from "../../lib/speech";
import { lessonContext } from "../rehearsal";
import { useCountdown, useDictation } from "../rehearsal";
import { loadState, saveState, type DrillRecord } from "../../lib/store";
import { appendSpoken, drillInfo, spokenSeconds, type DrillTopic } from "./drills";

export type DrillPhase = "ready" | "running" | "finished";

/** The context of a drill: the saved rehearsal, with the drill's topic in place of the theme. */
function drillContext(topic: DrillTopic) {
  return lessonContext({
    ...loadState(),
    subject: topic.subject,
    themeLabel: topic.label,
    theme: topic.text,
  });
}

/**
 * One drill, from the start of the clock to the feedback: the countdown (it stops by itself), the dictation (with
 * the typing fallback: the transcript is always editable), the question of the "answer" drill and the feedback.
 */
export function useDrillSession(drill: DrillId, topic: DrillTopic, onSaved: (record: DrillRecord) => void) {
  const info = drillInfo(drill);
  const seconds = info.minutes * 60;
  const countdown = useCountdown(seconds);
  const [transcript, setTranscript] = useState("");
  const [phase, setPhase] = useState<DrillPhase>("ready");
  const dictation = useDictation((phrase) => setTranscript((prev) => appendSpoken(prev, phrase)));
  const { stop: stopDictation, start: startDictation } = dictation;

  // The clock ends the drill: the microphone stops with it, as in the exam.
  useEffect(() => {
    if (phase === "running" && countdown.remaining === 0) {
      stopDictation();
      setPhase("finished");
    }
  }, [phase, countdown.remaining, stopDictation]);

  const question = useMutation({ mutationFn: () => requestDrillQuestion(drillContext(topic)) });
  const feedback = useMutation({
    mutationFn: (): Promise<DrillFeedback> => {
      const spoken = spokenSeconds(seconds, countdown.remaining);
      return requestDrillFeedback({
        context: drillContext(topic),
        drill,
        transcript: transcript.trim(),
        durationSec: spoken,
        ...(drill === "answer" && question.data ? { question: question.data.question } : {}),
      });
    },
    onSuccess: (data) => {
      const record: DrillRecord = {
        when: new Date().toISOString(),
        verdict: data.verdict,
        nextTry: data.nextTry,
        durationSec: spokenSeconds(seconds, countdown.remaining),
      };
      saveState({ ...loadState(), drillResults: { ...loadState().drillResults, [drill]: record } });
      onSaved(record);
    },
  });

  const start = () => {
    setTranscript("");
    feedback.reset();
    setPhase("running");
    countdown.start();
    startDictation(languageFor(topic.subject));
  };

  const stop = () => {
    stopDictation();
    setPhase("finished");
  };

  const again = () => {
    feedback.reset();
    setPhase("ready");
    setTranscript("");
  };

  return {
    info,
    seconds,
    remaining: countdown.remaining ?? seconds,
    phase,
    transcript,
    setTranscript,
    dictation,
    start,
    stop,
    again,
    question,
    feedback,
    needsQuestion: drill === "answer" && !question.data,
  };
}
