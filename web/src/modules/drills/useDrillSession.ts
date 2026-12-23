import { useEffect, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import type { DrillFeedback, DrillId } from "../../api/models";
import { requestDrillFeedback, requestDrillQuestion } from "../../api/training";
import { languageFor } from "../../lib/speech";
import { EMPTY_PLAN, loadState, saveState, type DrillRecord } from "../../lib/store";
import { lessonContext } from "../rehearsal";
import { useCountdown, useDictation } from "../rehearsal";
import { appendSpoken, drillInfo, spokenSeconds, type DrillTopic } from "./drills";

export type DrillPhase = "ready" | "running" | "finished";

/** What the feedback was asked for, and the seconds spoken at the moment of the request. */
export interface SentFeedback {
  feedback: DrillFeedback;
  durationSec: number;
}

/**
 * The context of a drill: the drill's own topic. The saved rehearsal's plan and cut belong to its theme, so they go
 * only when the drill is about that same theme.
 */
function drillContext(topic: DrillTopic) {
  const saved = loadState();
  const sameTheme = saved.theme === topic.text;
  return lessonContext({
    ...saved,
    subject: topic.subject,
    themeLabel: topic.label,
    theme: topic.text,
    cut: sameTheme ? saved.cut : "",
    plan: sameTheme ? saved.plan : { ...EMPTY_PLAN },
  });
}

/**
 * One drill, from the start of the clock to the feedback: the countdown (it stops by itself, or by hand), the
 * dictation (with the typing fallback: the transcript is always editable), the question of the "answer" drill and the
 * feedback. `endedByClock` tells the two ways a drill ends apart.
 */
export function useDrillSession(drill: DrillId, topic: DrillTopic, onSaved: (record: DrillRecord) => void) {
  const info = drillInfo(drill);
  const seconds = info.minutes * 60;
  const countdown = useCountdown(seconds);
  const { stop: stopCountdown, start: startCountdown } = countdown;
  const [transcript, setTranscript] = useState("");
  const [phase, setPhase] = useState<DrillPhase>("ready");
  const [endedByClock, setEndedByClock] = useState(false);
  const dictation = useDictation((phrase) => setTranscript((prev) => appendSpoken(prev, phrase)));
  const { stop: stopDictation, start: startDictation } = dictation;

  // The clock ends the drill: the microphone stops with it, as in the exam.
  useEffect(() => {
    if (phase === "running" && countdown.remaining === 0) {
      stopDictation();
      setEndedByClock(true);
      setPhase("finished");
    }
  }, [phase, countdown.remaining, stopDictation]);

  const question = useMutation({ mutationFn: () => requestDrillQuestion(drillContext(topic)) });
  const feedback = useMutation({
    mutationFn: async (): Promise<SentFeedback> => {
      const durationSec = spokenSeconds(seconds, countdown.remaining);
      const result = await requestDrillFeedback({
        context: drillContext(topic),
        drill,
        transcript: transcript.trim(),
        durationSec,
        ...(drill === "answer" && question.data ? { question: question.data.question } : {}),
      });
      return { feedback: result, durationSec };
    },
    onSuccess: ({ feedback: data, durationSec }) => {
      const record: DrillRecord = {
        when: new Date().toISOString(),
        verdict: data.verdict,
        nextTry: data.nextTry,
        durationSec,
      };
      const saved = loadState();
      saveState({ ...saved, drillResults: { ...saved.drillResults, [drill]: record } });
      onSaved(record);
    },
  });

  const start = () => {
    setTranscript("");
    feedback.reset();
    setEndedByClock(false);
    setPhase("running");
    startCountdown();
    startDictation(languageFor(topic.subject));
  };

  const stop = () => {
    stopCountdown();
    stopDictation();
    setEndedByClock(false);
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
    endedByClock,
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
