import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createDictation, type DictationError } from "../../lib/speech";

export const DICTATION_MESSAGE: Record<DictationError, string> = {
  denied: "Microfone recusado. Você pode digitar a transcrição.",
  unavailable: "Este navegador não reconhece o idioma desta disciplina. Digite o texto.",
  failed: "O microfone parou. Clique em Responder falando para tentar de novo, ou digite.",
};

export interface DictationState {
  supported: boolean;
  listening: boolean;
  /** The phrase being recognised, before the browser commits it. */
  interim: string;
  error: string | null;
  start(language: string): void;
  stop(): void;
}

/**
 * One recogniser for the whole screen (the lesson and the answers switch between them, as the legacy did).
 * `onFinal` receives each committed phrase; it is read through a ref, so it may close over the current state.
 */
export function useDictation(onFinal: (text: string) => void): DictationState {
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState("");
  const [error, setError] = useState<string | null>(null);
  const finalRef = useRef(onFinal);
  useEffect(() => {
    finalRef.current = onFinal;
  });

  const dictation = useMemo(
    () =>
      createDictation({
        onInterim: setInterim,
        onFinal: (text) => {
          setInterim("");
          finalRef.current(text);
        },
        onError: (kind) => setError(DICTATION_MESSAGE[kind]),
        onStop: () => {
          setListening(false);
          setInterim("");
        },
      }),
    [],
  );

  useEffect(() => () => dictation?.stop(), [dictation]);

  const start = useCallback(
    (language: string) => {
      if (!dictation) return;
      setError(null);
      setListening(true);
      dictation.start(language);
    },
    [dictation],
  );

  const stop = useCallback(() => dictation?.stop(), [dictation]);

  return { supported: dictation !== null, listening, interim, error, start, stop };
}
