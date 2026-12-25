import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent, { type UserEvent } from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Button } from "../../src/components/ui";
import { freshState, loadState, parseState, saveState } from "../../src/lib/store";
import { questionsRequest } from "../../src/modules/rehearsal/context";
import { startRun } from "../../src/modules/rehearsal/transcript";
import { fail, fakeApi } from "../helpers/api";
import { EVALUATION, SUBJECTS } from "../helpers/data";
import { renderScreen } from "../helpers/screen";

/** Opens a closed step from its row button, as the candidate does ("Abrir", or "Ver" once it is done). */
async function openStep(user: UserEvent, title: string) {
  if (screen.queryByRole("button", { name: `Fechar: ${title}` })) return;
  await user.click(
    screen.getByRole("button", { name: (name) => name === `Abrir: ${title}` || name === `Ver: ${title}` }),
  );
}

const { dictation, handlersRef } = vi.hoisted(() => {
  const dictation = { start: vi.fn(), stop: vi.fn(), isActive: vi.fn(() => false) };
  return { dictation, handlersRef: { current: null as null | Record<string, (...args: unknown[]) => void> } };
});

vi.mock("../../src/lib/speech", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../src/lib/speech")>()),
  isDictationSupported: () => true,
  createDictation: (handlers: Record<string, (...args: unknown[]) => void>) => {
    handlersRef.current = handlers;
    return dictation;
  },
}));

beforeEach(() => {
  dictation.start.mockClear();
  dictation.stop.mockClear();
  vi.spyOn(Math, "random").mockReturnValue(0);
});

describe("Simulado: disciplina guardada que não existe mais", () => {
  it("a primeira disciplina da lista assume o lugar, e o sorteio volta a funcionar", async () => {
    saveState({ ...freshState(), subject: "Disciplina extinta", themeLabel: "Tema 2 (2018)" });
    const { user } = await renderScreen("/simulado");
    const select = await screen.findByLabelText("Disciplina");
    expect(select).toHaveValue(SUBJECTS[0]?.name);
    await waitFor(() => expect(loadState().subject).toBe(SUBJECTS[0]?.name));
    expect(loadState().themeLabel).toBe("");
    await user.click(screen.getByRole("button", { name: "Sortear tema de 2018" }));
    expect(screen.getByText("Tema 1 (2018)")).toBeInTheDocument();
  });

  it("editar o tema à mão apaga o rótulo do sorteio", async () => {
    const { user } = await renderScreen("/simulado");
    await user.click(screen.getByRole("button", { name: "Sortear tema de 2018" }));
    expect(screen.getByText("Tema 1 (2018)")).toBeInTheDocument();
    await openStep(user, "Sorteio do tema");
    await user.type(screen.getByLabelText("Tema sorteado"), "!");
    expect(screen.getByText("tema digitado")).toBeInTheDocument();
    expect(loadState().themeLabel).toBe("");
  });
});

describe("Simulado: falhas e avisos", () => {
  it("copiar o pedido com falha do servidor mostra o erro e 'Tentar de novo'", async () => {
    const api = fakeApi({ "POST /api/panel/evaluation-prompt": fail(503, "Modelo fora do ar.") });
    const { user } = await renderScreen("/simulado", { api });
    await openStep(user, "Resultado");
    vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue(undefined);
    await user.click(screen.getByRole("button", { name: "Copiar texto para outra IA" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Modelo fora do ar.");
    expect(screen.getByRole("button", { name: "Tentar de novo" })).toBeInTheDocument();
  });

  it("avaliar com falha do servidor mostra o erro em destaque e 'Tentar de novo', que avalia de novo", async () => {
    const api = fakeApi({ "POST /api/panel/evaluation": fail(502, "A banca não conseguiu avaliar a aula.") });
    saveState({ ...freshState(), transcript: Array.from({ length: 130 }, () => "palavra").join(" ") });
    const { user } = await renderScreen("/simulado", { api });
    await openStep(user, "Resultado");
    await user.click(screen.getByRole("button", { name: "Avaliar minha aula" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("A banca não conseguiu avaliar a aula.");
    await user.click(screen.getByRole("button", { name: "Tentar de novo" }));
    expect(api.calls("POST /api/panel/evaluation")).toHaveLength(2);
  });

  it("a aba escondida para o microfone e avisa, com o texto da versão legada", async () => {
    const { user } = await renderScreen("/simulado");
    await openStep(user, "A aula");
    await user.click(screen.getByRole("button", { name: "Entrar na sala e começar" }));
    dictation.stop.mockClear();
    const visibility = Object.getOwnPropertyDescriptor(document, "visibilityState");
    Object.defineProperty(document, "visibilityState", { configurable: true, get: () => "hidden" });
    act(() => {
      document.dispatchEvent(new Event("visibilitychange"));
    });
    if (visibility) Object.defineProperty(document, "visibilityState", visibility);
    else delete (document as unknown as Record<string, unknown>).visibilityState;
    expect(dictation.stop).toHaveBeenCalled();
    expect(
      screen.getByText(
        "A aba ficou escondida e o microfone parou. Clique em Encerrar ou continue digitando.",
      ),
    ).toBeInTheDocument();
  });

  it("o relógio da aula não é anunciado a cada segundo", async () => {
    const { user } = await renderScreen("/simulado");
    await openStep(user, "A aula");
    const clock = document.querySelector(".wall-clock, .wall-clock-covered");
    expect(clock).not.toBeNull();
    expect(clock).not.toHaveAttribute("aria-live");
  });
});

describe("resultado guardado", () => {
  it("a avaliação fica no estado e sobrevive a um recarregamento", async () => {
    const api = fakeApi({ "POST /api/panel/evaluation": EVALUATION });
    saveState({ ...freshState(), transcript: Array.from({ length: 130 }, () => "palavra").join(" ") });
    const { user } = await renderScreen("/simulado", { api });
    await openStep(user, "Resultado");
    await user.click(screen.getByRole("button", { name: "Avaliar minha aula" }));
    await screen.findByRole("region", { name: "Resultado da avaliação" });
    expect(loadState().lastEvaluation).toEqual(EVALUATION);
  });
});

describe("perguntas", () => {
  it("o pedido de perguntas usa só a aula atual, não as rodadas anteriores", () => {
    const transcript = `${startRun("aula velha")}aula nova`;
    const request = questionsRequest({ ...freshState(), transcript });
    expect(request.transcript).toBe("aula nova");
  });
});

describe("estado guardado", () => {
  it("uma cópia sem o campo da avaliação continua válida, com avaliação vazia", () => {
    const older: Partial<ReturnType<typeof freshState>> = freshState();
    delete older.lastEvaluation;
    const parsed = parseState(older);
    expect(parsed).not.toBeNull();
    expect(parsed?.lastEvaluation).toBeNull();
  });
});

describe("botão ocupado", () => {
  it("continua focável e ignora o clique enquanto carrega", async () => {
    const onClick = vi.fn();
    const user = userEvent.setup();
    render(
      <Button loading onClick={onClick}>
        Enviar
      </Button>,
    );
    const button = screen.getByRole("button", { name: "Enviar" });
    expect(button).not.toBeDisabled();
    expect(button).toHaveAttribute("aria-disabled", "true");
    button.focus();
    expect(button).toHaveFocus();
    await user.click(button);
    fireEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });
});
