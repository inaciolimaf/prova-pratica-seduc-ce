import { useCallback, useEffect, useRef, useState } from "react";
import { languageFor } from "../../lib/speech";
import { unlockAudio } from "../../lib/sound";
import { loadState, saveState, type RehearsalState } from "../../lib/store";
import { useDictation } from "./useDictation";
import { useCountdown } from "./useCountdown";
import { useLessonTimer } from "./useLessonTimer";
import { appendDictated, startRun } from "./transcript";
import { QUESTIONS_LIMIT_SEC } from "./timer";

export type Patch = Partial<RehearsalState> | ((prev: RehearsalState) => Partial<RehearsalState>);

/** Where the dictated phrases go: the lesson's transcript, or the answer to question `n`. */
export type DictationTarget = "lesson" | number | null;

export const TIME_OUT_NOTICE = "Tempo esgotado. Na prova, a banca interromperia aqui.";
export const HIDDEN_TAB_NOTICE =
  "A aba ficou escondida e o microfone parou. Clique em Encerrar ou continue digitando.";

/**
 * Everything the rehearsal screen shares between its steps: the saved state, the lesson clock, the dictation and
 * the questioning clock. The steps read and change it through this one object.
 */
export function useRehearsalSession() {
  const [state, setState] = useState<RehearsalState>(loadState);
  const [target, setTarget] = useState<DictationTarget>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    saveState(state);
  }, [state]);

  const update = useCallback((patch: Patch) => {
    setState((prev) => ({ ...prev, ...(typeof patch === "function" ? patch(prev) : patch) }));
  }, []);

  const lesson = useLessonTimer({
    beep15: state.beep15,
    onFinish: (durationSec, timedOut) => {
      update({ durationSec });
      setNotice(timedOut ? TIME_OUT_NOTICE : null);
    },
  });

  const dictation = useDictation((text) => {
    if (target === "lesson") {
      update((prev) => ({
        transcript: appendDictated(prev.transcript, text, lesson.running ? lesson.elapsedSec : null),
      }));
    } else if (typeof target === "number") {
      update((prev) => ({
        questions: prev.questions.map((slot, index) =>
          index === target ? { ...slot, answer: appendDictated(slot.answer, text, null) } : slot,
        ),
      }));
    }
  });
  const { stop: stopDictation } = dictation;

  // The recogniser follows the lesson: when the clock stops, the listening stops too.
  useEffect(() => {
    if (!lesson.running) stopDictation();
  }, [lesson.running, stopDictation]);

  // A hidden tab stops the browser's microphone; the candidate is told, as the legacy screen did.
  const runningRef = useRef(lesson.running);
  runningRef.current = lesson.running;
  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === "hidden" && runningRef.current) {
        stopDictation();
        setNotice(HIDDEN_TAB_NOTICE);
      }
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [stopDictation]);

  const countdown = useCountdown(QUESTIONS_LIMIT_SEC);

  const startLesson = () => {
    unlockAudio();
    dictation.stop();
    setNotice(null);
    update((prev) => ({ transcript: startRun(prev.transcript), durationSec: null }));
    setTarget("lesson");
    lesson.start();
    dictation.start(languageFor(state.subject));
  };

  const endLesson = () => lesson.finish(false);

  /** The microphone button of an answer: it listens to that answer, or stops when it already does. */
  const toggleAnswer = (index: number) => {
    if (dictation.listening && target === index) {
      dictation.stop();
      return;
    }
    if (lesson.running) return;
    dictation.stop();
    setTarget(index);
    dictation.start(languageFor(state.subject));
  };

  return {
    state,
    update,
    target,
    notice,
    setNotice,
    lesson,
    dictation,
    countdown,
    startLesson,
    endLesson,
    toggleAnswer,
    setTarget,
  };
}

export type RehearsalSession = ReturnType<typeof useRehearsalSession>;
