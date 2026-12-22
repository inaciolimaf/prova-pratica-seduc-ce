import { afterEach, describe, expect, it, vi } from "vitest";
import { createDictation, isDictationSupported, languageFor } from "../../src/lib/speech";

type Listener = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: unknown) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: ReturnType<typeof vi.fn>;
  stop: ReturnType<typeof vi.fn>;
};

/** Installs a fake `SpeechRecognition` and returns the instance the next `createDictation` builds. */
function installRecognition(): Listener {
  const instance = { start: vi.fn(), stop: vi.fn() } as unknown as Listener;
  class FakeRecognition {
    constructor() {
      Object.assign(this, instance);
      Object.defineProperty(this, "_self", { value: instance });
      return instance;
    }
  }
  vi.stubGlobal("SpeechRecognition", FakeRecognition);
  return instance;
}

const result = (text: string, isFinal: boolean) => ({ isFinal, 0: { transcript: text } });

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("idioma da aula", () => {
  it("língua inglesa e espanhola têm o seu idioma; as outras, português", () => {
    expect(languageFor("Língua Inglesa")).toBe("en-US");
    expect(languageFor("Língua Espanhola")).toBe("es-ES");
    expect(languageFor("Matemática")).toBe("pt-BR");
  });
});

describe("ditado", () => {
  it("sem a API do navegador: não há ditado", () => {
    vi.stubGlobal("SpeechRecognition", undefined);
    vi.stubGlobal("webkitSpeechRecognition", undefined);
    expect(isDictationSupported()).toBe(false);
    expect(
      createDictation({ onInterim: vi.fn(), onFinal: vi.fn(), onError: vi.fn(), onStop: vi.fn() }),
    ).toBeNull();
  });

  it("separa frases finais e parciais, com interesse só nas finais", () => {
    const recognition = installRecognition();
    const onFinal = vi.fn();
    const onInterim = vi.fn();
    const dictation = createDictation({ onInterim, onFinal, onError: vi.fn(), onStop: vi.fn() });
    dictation?.start("pt-BR");
    expect(recognition.lang).toBe("pt-BR");
    expect(recognition.continuous).toBe(true);
    recognition.onresult?.({
      resultIndex: 0,
      results: [result(" bom dia ", true), result("turma", false)],
    });
    expect(onFinal).toHaveBeenCalledWith("bom dia");
    expect(onInterim).toHaveBeenCalledWith("turma");
  });

  it("reinicia sozinho quando o navegador encerra a sessão enquanto o candidato quer", () => {
    const recognition = installRecognition();
    const dictation = createDictation({
      onInterim: vi.fn(),
      onFinal: vi.fn(),
      onError: vi.fn(),
      onStop: vi.fn(),
    });
    dictation?.start("pt-BR");
    recognition.onend?.();
    expect(recognition.start).toHaveBeenCalledTimes(2);
    dictation?.stop();
    recognition.onend?.();
    expect(recognition.start).toHaveBeenCalledTimes(2);
  });

  it("permissão negada encerra e avisa; silêncio não é erro", () => {
    const recognition = installRecognition();
    const onError = vi.fn();
    const onStop = vi.fn();
    const dictation = createDictation({ onInterim: vi.fn(), onFinal: vi.fn(), onError, onStop });
    dictation?.start("pt-BR");
    recognition.onerror?.({ error: "no-speech" });
    expect(onError).not.toHaveBeenCalled();
    recognition.onerror?.({ error: "not-allowed" });
    expect(onError).toHaveBeenCalledWith("denied");
    expect(onStop).toHaveBeenCalled();
    expect(dictation?.isActive()).toBe(false);
  });

  it("idioma sem suporte vira 'unavailable'; outro erro vira 'failed'", () => {
    const recognition = installRecognition();
    const onError = vi.fn();
    const dictation = createDictation({ onInterim: vi.fn(), onFinal: vi.fn(), onError, onStop: vi.fn() });
    dictation?.start("en-US");
    // The first refusal of the language retries with the default one (the browser ends the session; onend restarts).
    recognition.onerror?.({ error: "language-not-supported" });
    expect(onError).not.toHaveBeenCalled();
    recognition.onend?.();
    expect(recognition.lang).toBe("pt-BR");
    expect(recognition.start).toHaveBeenCalledTimes(2);
    recognition.onerror?.({ error: "language-not-supported" });
    expect(onError).toHaveBeenLastCalledWith("unavailable");
    dictation?.start("en-US");
    recognition.onerror?.({ error: "network" });
    expect(onError).toHaveBeenLastCalledWith("failed");
  });

  it("start duas vezes não inicia de novo", () => {
    const recognition = installRecognition();
    const dictation = createDictation({
      onInterim: vi.fn(),
      onFinal: vi.fn(),
      onError: vi.fn(),
      onStop: vi.fn(),
    });
    dictation?.start("pt-BR");
    dictation?.start("pt-BR");
    expect(recognition.start).toHaveBeenCalledTimes(1);
  });
});

describe("ditado: início e parada", () => {
  it("start logo depois de stop espera o onend, sem lançar InvalidStateError", () => {
    const recognition = installRecognition();
    const dictation = createDictation({
      onInterim: vi.fn(),
      onFinal: vi.fn(),
      onError: vi.fn(),
      onStop: vi.fn(),
    });
    dictation?.start("pt-BR");
    dictation?.stop();
    dictation?.start("en-US");
    expect(recognition.start).toHaveBeenCalledTimes(1);
    recognition.onend?.();
    expect(recognition.lang).toBe("en-US");
    expect(recognition.start).toHaveBeenCalledTimes(2);
    expect(dictation?.isActive()).toBe(true);
  });

  it("se o navegador recusar o start, avisa e desliga a escuta", () => {
    const recognition = installRecognition();
    recognition.start = vi.fn(() => {
      throw new Error("InvalidStateError");
    });
    const onError = vi.fn();
    const onStop = vi.fn();
    const dictation = createDictation({ onInterim: vi.fn(), onFinal: vi.fn(), onError, onStop });
    dictation?.start("pt-BR");
    expect(onError).toHaveBeenCalledWith("failed");
    expect(onStop).toHaveBeenCalled();
    expect(dictation?.isActive()).toBe(false);
  });
});
