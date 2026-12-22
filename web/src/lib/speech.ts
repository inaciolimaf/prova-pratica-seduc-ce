/**
 * Dictation with the browser's Web Speech API (`SpeechRecognition`). Continuous, with interim results, and it
 * restarts itself when the browser ends a session while the candidate still wants it. Without the API
 * (Firefox, most phones) `createDictation` returns null and the screen says so.
 */

/** The language used when the browser does not know the lesson's language (and for the fallback retry). */
export const FALLBACK_LANGUAGE = "pt-BR";

export type DictationError = "denied" | "unavailable" | "failed";

export interface DictationHandlers {
  onInterim(text: string): void;
  onFinal(text: string): void;
  onError(kind: DictationError): void;
  onStop(): void;
}

export interface Dictation {
  start(language: string): void;
  stop(): void;
  isActive(): boolean;
}

/** The language of the lesson: the subject's own language, else Portuguese. */
export function languageFor(subject: string): string {
  if (subject === "Língua Inglesa") return "en-US";
  if (subject === "Língua Espanhola") return "es-ES";
  return FALLBACK_LANGUAGE;
}

interface RecognitionResult {
  isFinal: boolean;
  0: { transcript: string };
}

interface RecognitionEvent {
  resultIndex: number;
  results: ArrayLike<RecognitionResult>;
}

interface RecognitionErrorEvent {
  error: string;
}

interface RecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: RecognitionEvent) => void) | null;
  onerror: ((event: RecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
}

type RecognitionConstructor = new () => RecognitionLike;

function recognitionConstructor(): RecognitionConstructor | null {
  if (typeof window === "undefined") return null;
  const scope = window as unknown as {
    SpeechRecognition?: RecognitionConstructor;
    webkitSpeechRecognition?: RecognitionConstructor;
  };
  return scope.SpeechRecognition ?? scope.webkitSpeechRecognition ?? null;
}

export function isDictationSupported(): boolean {
  return recognitionConstructor() !== null;
}

/** Maps the browser's error codes to the three the screen explains in Portuguese. */
function errorKind(code: string): DictationError | null {
  if (code === "no-speech" || code === "aborted") return null;
  if (code === "not-allowed" || code === "service-not-allowed") return "denied";
  if (code === "language-not-supported") return "unavailable";
  return "failed";
}

function collect(event: RecognitionEvent): { final: string; interim: string } {
  let final = "";
  let interim = "";
  for (let i = event.resultIndex; i < event.results.length; i += 1) {
    const result = event.results[i];
    if (result.isFinal) final += result[0].transcript;
    else interim += result[0].transcript;
  }
  return { final: final.trim(), interim: interim.trim() };
}

/** Returns null when the browser has no speech recognition. */
export function createDictation(handlers: DictationHandlers): Dictation | null {
  const Constructor = recognitionConstructor();
  if (!Constructor) return null;
  const recognition = new Constructor();
  recognition.continuous = true;
  recognition.interimResults = true;
  /** The candidate wants the microphone on. */
  let active = false;
  /** `stop()` was called and the browser has not yet ended the session (`onend` pending). */
  let ending = false;
  /** A `start()` that arrived while the previous session was still ending; it runs in `onend`. */
  let pending: string | null = null;
  /** Whether the fallback language was already tried for this session. */
  let fellBack = false;

  const begin = (language: string) => {
    recognition.lang = language;
    try {
      recognition.start();
    } catch {
      active = false;
      handlers.onError("failed");
      handlers.onStop();
    }
  };

  recognition.onresult = (event) => {
    const { final, interim } = collect(event);
    handlers.onInterim(interim);
    if (final) handlers.onFinal(final);
  };
  recognition.onerror = (event) => {
    // The language is missing on this browser: try the default one once; the browser then ends the session
    // and `onend` starts it again.
    const canFallBack = !fellBack && recognition.lang !== FALLBACK_LANGUAGE;
    if (event.error === "language-not-supported" && active && canFallBack) {
      fellBack = true;
      recognition.lang = FALLBACK_LANGUAGE;
      return;
    }
    const kind = errorKind(event.error);
    if (kind === null) return;
    active = false;
    handlers.onError(kind);
    handlers.onStop();
  };
  recognition.onend = () => {
    ending = false;
    if (pending !== null) {
      const language = pending;
      pending = null;
      begin(language);
      return;
    }
    if (!active) return;
    // The browser ends a session by itself after a silence: start it again while the candidate wants it.
    try {
      recognition.start();
    } catch {
      active = false;
      handlers.onStop();
    }
  };

  return {
    start(language: string) {
      if (active) return;
      active = true;
      fellBack = false;
      if (ending) {
        // Chrome throws InvalidStateError when start() comes before the previous stop has finished.
        pending = language;
        return;
      }
      begin(language);
    },
    stop() {
      if (!active) return;
      active = false;
      pending = null;
      ending = true;
      recognition.stop();
      handlers.onStop();
    },
    isActive: () => active,
  };
}
