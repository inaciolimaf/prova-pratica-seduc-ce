import { act, screen, waitFor, within } from "@testing-library/react";
import type { UserEvent } from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { freshState, loadState, saveState } from "../../src/lib/store";
import { fail, fakeApi, streamed } from "../helpers/api";
import { EVALUATION, LONG_LESSON } from "../helpers/data";
import { expectOneBoard, renderScreen } from "../helpers/screen";

/** The browser's speech recogniser is replaced by a fake that the test drives phrase by phrase. */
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

const say = (text: string) => act(() => handlersRef.current?.onFinal(text));

beforeEach(() => {
  dictation.start.mockClear();
  dictation.stop.mockClear();
  vi.spyOn(Math, "random").mockReturnValue(0);
});

/** Opens a closed step from its row button, as the candidate does ("Abrir", or "Ver" once it is done). */
async function openStep(user: UserEvent, title: string) {
  if (screen.queryByRole("button", { name: `Fechar: ${title}` })) return;
  await user.click(
    screen.getByRole("button", {
      name: (name) => name === `Abrir: ${title}` || name === `Ver: ${title}`,
    }),
  );
}

async function drawTheme() {
  const mounted = await renderScreen("/simulado");
  await mounted.user.click(screen.getByRole("button", { name: "Sortear tema de 2018" }));
  return mounted;
}

describe("Simulado: sorteio e plano", () => {
  it("a tela é um só quadro, com a frase de título e os fatos escritos no topo", async () => {
    await renderScreen("/simulado");
    expectOneBoard();
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Dê a aula. A banca IA avalia.");
    expect(screen.getByText("Prova prática SEDUC-CE 2026, simulado")).toBeInTheDocument();
  });

  it("sortear tema de 2018 escreve o tema no topo, e o passo do tema mostra o texto", async () => {
    const { user } = await drawTheme();
    expect(screen.getByText("Tema 1 (2018)")).toBeInTheDocument();
    expect(document.querySelector(".dominant-figure")).toHaveTextContent("Gêneros textuais");
    await openStep(user, "Sorteio do tema");
    expect(screen.getByLabelText("Tema sorteado")).toHaveValue("Gêneros textuais");
  });

  it("disciplina sem temas de 2018 desabilita o sorteio de 2018", async () => {
    const { user } = await renderScreen("/simulado");
    await user.selectOptions(screen.getByLabelText("Disciplina"), "Língua Inglesa");
    expect(screen.getByRole("button", { name: "Sortear tema de 2018" })).toBeDisabled();
    expect(screen.getByText(/Em 2018 não houve AEE/)).toBeInTheDocument();
  });

  it("revisar o plano mostra o texto da banca crescendo", async () => {
    const api = fakeApi({ "POST /api/panel/plan-review": streamed(["O plano ", "está claro."]) });
    const mounted = await renderScreen("/simulado", { api });
    await mounted.user.click(screen.getByRole("button", { name: "Sortear tema de 2018" }));
    await mounted.user.click(screen.getByRole("button", { name: "Revisar o plano com a banca" }));
    expect(await screen.findByText("O plano está claro.")).toBeInTheDocument();
    const [call] = api.calls("POST /api/panel/plan-review");
    expect(call?.body).toMatchObject({ subject: "Língua Portuguesa", theme: "Gêneros textuais" });
  });

  it("revisar sem tema fica desabilitado, com a dica", async () => {
    const { user } = await renderScreen("/simulado");
    await openStep(user, "Plano de aula");
    expect(screen.getByRole("button", { name: "Revisar o plano com a banca" })).toBeDisabled();
    expect(screen.getByText("Sorteie ou digite um tema primeiro.")).toBeInTheDocument();
  });

  it("erro da banca na revisão aparece em português", async () => {
    const api = fakeApi({
      "POST /api/panel/plan-review": fail(503, "A banca IA não está disponível agora."),
    });
    const mounted = await renderScreen("/simulado", { api });
    await mounted.user.click(screen.getByRole("button", { name: "Sortear tema de 2018" }));
    await mounted.user.click(screen.getByRole("button", { name: "Revisar o plano com a banca" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("A banca IA não está disponível agora.");
  });

  it("não há campo de série nem de foto do quadro", async () => {
    await renderScreen("/simulado");
    expect(screen.queryByLabelText(/série|\bano\b/i)).toBeNull();
    expect(screen.queryByLabelText(/foto/i)).toBeNull();
  });
});

describe("Simulado: a aula", () => {
  it("o relógio começa visível e some quando a aula começa sem cronômetro; a frase dita entra com o instante", async () => {
    const mounted = await drawTheme();
    await openStep(mounted.user, "A aula");
    expect(screen.getByRole("timer")).toHaveTextContent("20:00");
    await mounted.user.click(screen.getByRole("button", { name: "Entrar na sala e começar" }));
    expect(screen.getByText("relógio coberto")).toBeInTheDocument();
    expect(dictation.start).toHaveBeenCalledWith("pt-BR");
    say("bom dia turma");
    expect(screen.getByLabelText("Transcrição da aula")).toHaveValue("[00:00] bom dia turma");
  });

  it("encerrar a aula grava a duração e para o ditado", async () => {
    const mounted = await drawTheme();
    await openStep(mounted.user, "A aula");
    await mounted.user.click(screen.getByRole("button", { name: "Entrar na sala e começar" }));
    await mounted.user.click(screen.getByRole("button", { name: "Encerrar aula" }));
    expect(dictation.stop).toHaveBeenCalled();
    expect(screen.getByRole("timer", { name: "Duração da aula" })).toHaveTextContent("00:00");
    expect(loadState().durationSec).toBe(0);
  });

  it("a transcrição digitada fica guardada", async () => {
    const mounted = await drawTheme();
    await openStep(mounted.user, "A aula");
    await mounted.user.click(screen.getByLabelText("Transcrição da aula"));
    await mounted.user.paste("texto digitado");
    expect(loadState().transcript).toBe("texto digitado");
  });
});

describe("Simulado: arguição e avaliação", () => {
  it("as perguntas aparecem com o campo de resposta e o cronômetro de 5 minutos", async () => {
    const api = fakeApi({
      "POST /api/panel/questions": [
        { who: "Pedagogo", question: "Como avalia?" },
        { who: "Professor da área 1", question: "Qual o conceito?" },
        { who: "Professor da área 2", question: "Cite um autor." },
      ],
    });
    saveState({ ...freshState(), transcript: LONG_LESSON.slice(0, 300) });
    const mounted = await renderScreen("/simulado", { api });
    await openStep(mounted.user, "Arguição da banca");
    await mounted.user.click(screen.getByRole("button", { name: "Receber as perguntas" }));
    expect(await screen.findByText("Como avalia?")).toBeInTheDocument();
    expect(screen.getByText("Pedagogo")).toBeInTheDocument();
    expect(screen.getByLabelText("Resposta à pergunta 2")).toBeInTheDocument();
    expect(screen.getByText(/Arguição: 05:00/)).toBeInTheDocument();
    expect(mounted.api.calls().filter((call) => !call.path.startsWith("/api/auth/"))).toHaveLength(2);
  });

  it("sem transcrição suficiente, receber perguntas fica desabilitado", async () => {
    const { user } = await renderScreen("/simulado");
    await openStep(user, "Arguição da banca");
    expect(screen.getByRole("button", { name: "Receber as perguntas" })).toBeDisabled();
    expect(screen.getByText(/Dê a aula primeiro/)).toBeInTheDocument();
  });

  it("avaliar mostra a nota do servidor e guarda no histórico", async () => {
    const api = fakeApi({ "POST /api/panel/evaluation": EVALUATION });
    saveState({ ...freshState(), subject: "Língua Portuguesa", theme: "Gêneros", transcript: LONG_LESSON });
    const { user } = await renderScreen("/simulado", { api });
    await openStep(user, "Resultado");
    await user.click(screen.getByRole("button", { name: "Avaliar minha aula" }));
    const result = await screen.findByRole("region", { name: "Resultado da avaliação" });
    expect(result).toHaveTextContent("18,50");
    expect(within(result).getByText("Comentário a")).toBeInTheDocument();
    expect(loadState().history).toHaveLength(1);
    expect(loadState().history[0]?.score).toBe(18.5);
  });

  it("transcrição curta desabilita avaliar e explica", async () => {
    const { user } = await renderScreen("/simulado");
    await openStep(user, "Resultado");
    expect(screen.getByRole("button", { name: "Avaliar minha aula" })).toBeDisabled();
    expect(screen.getByText(/A transcrição está curta demais/)).toBeInTheDocument();
  });

  it("copiar o texto para a área de transferência", async () => {
    const api = fakeApi({ "POST /api/panel/evaluation-prompt": { prompt: "PEDIDO" } });
    const { user } = await renderScreen("/simulado", { api });
    await openStep(user, "Resultado");
    // user-event installs its own clipboard on `navigator`: the test spies on that one.
    const writeText = vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue(undefined);
    await user.click(screen.getByRole("button", { name: "Copiar texto para outra IA" }));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith("PEDIDO"));
    expect(await screen.findByText(/Texto copiado/)).toBeInTheDocument();
  });

  it("sem permissão para a área de transferência, mostra o pedido para copiar à mão", async () => {
    const api = fakeApi({ "POST /api/panel/evaluation-prompt": { prompt: "PEDIDO MANUAL" } });
    const { user } = await renderScreen("/simulado", { api });
    await openStep(user, "Resultado");
    vi.spyOn(navigator.clipboard, "writeText").mockRejectedValue(new Error("negado"));
    await user.click(screen.getByRole("button", { name: "Copiar texto para outra IA" }));
    expect(await screen.findByRole("textbox", { name: "Pedido para copiar" })).toHaveValue("PEDIDO MANUAL");
  });
});
