import { act, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { fail, fakeApi } from "../helpers/api";
import { DRILL_FEEDBACK } from "../helpers/data";
import { renderScreen } from "../helpers/screen";
import { freshState, loadState, saveState } from "../../src/lib/store";

const FEEDBACK = "POST /api/panel/drill-feedback";
const QUESTION = "POST /api/panel/drill-question";
const THIRTY_WORDS = Array.from({ length: 30 }, (_, i) => `palavra${i}`).join(" ");

function withTheme() {
  saveState({ ...freshState(), themeLabel: "Tema 1 (2018)", theme: "Gêneros textuais" });
}

afterEach(() => {
  vi.useRealTimers();
});

describe("Treinos", () => {
  it("o relógio para sozinho ao fim do treino, e o retorno é mostrado e guardado", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    withTheme();
    const api = fakeApi({ [FEEDBACK]: DRILL_FEEDBACK });
    const { user } = await renderScreen("/treinos", { api });

    expect(screen.getByText("03:00")).toBeInTheDocument();
    expect(screen.getByText(/Este navegador não tem ditado/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Começar" }));
    fireEvent.change(screen.getByLabelText(/Sua fala/), { target: { value: THIRTY_WORDS } });

    act(() => vi.advanceTimersByTime(180_000));
    expect(await screen.findByRole("status")).toHaveTextContent("Tempo esgotado");
    expect(screen.getByText("00:00")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Receber retorno" }));
    expect(await screen.findByRole("heading", { name: /Retorno da banca IA: Quase/ })).toBeInTheDocument();
    expect(screen.getByText("A abertura disse o tema com clareza.")).toBeInTheDocument();
    expect(screen.getByText(/Hoje vocês vão identificar as partes de uma receita/)).toBeInTheDocument();
    expect(api.calls(FEEDBACK)[0]?.body).toMatchObject({
      drill: "intro",
      durationSec: 180,
      transcript: THIRTY_WORDS,
    });
    expect(loadState().drillResults.intro).toMatchObject({ verdict: "quase", durationSec: 180 });
    expect(screen.getByText(/Último resultado: Quase/)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Tentar de novo" }));
    expect(screen.queryByRole("heading", { name: /Retorno da banca IA/ })).not.toBeInTheDocument();
  });

  it("a banca recusa uma fala curta (422): a mensagem em português aparece", async () => {
    withTheme();
    const api = fakeApi({
      [FEEDBACK]: fail(422, "Fale pelo menos 25 palavras para receber um retorno útil."),
    });
    const { user } = await renderScreen("/treinos", { api });
    await user.type(screen.getByLabelText(/Sua fala/), "Bom dia a todos");
    await user.click(screen.getByRole("button", { name: "Receber retorno" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Fale pelo menos 25 palavras");
    expect(screen.getByRole("button", { name: "Tentar de novo" })).toBeInTheDocument();
  });

  it("sem fala nenhuma, 'Receber retorno' fica desligado", async () => {
    withTheme();
    await renderScreen("/treinos");
    expect(screen.getByRole("button", { name: "Receber retorno" })).toBeDisabled();
  });

  it("sem tema escolhido, pede para sortear ou escolher na página Temas", async () => {
    await renderScreen("/treinos");
    expect(screen.getByText(/Nenhum tema escolhido ainda/)).toBeInTheDocument();
    expect(screen.getByText("Escolha um tema para treinar.")).toBeInTheDocument();
  });

  it("'Responder a banca' pede a pergunta antes do retorno, e a manda junto", async () => {
    withTheme();
    const api = fakeApi({
      [QUESTION]: { who: "Pedagogo", question: "Como você verifica a aprendizagem?" },
      [FEEDBACK]: { ...DRILL_FEEDBACK, verdict: "bom" },
    });
    const { user } = await renderScreen("/treinos", { api });
    await user.click(screen.getByRole("button", { name: "Responder a banca · 2 min" }));
    expect(screen.getByRole("button", { name: "Receber retorno" })).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "Receber uma pergunta da banca" }));
    expect(await screen.findByText("Como você verifica a aprendizagem?")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Sua fala/), { target: { value: THIRTY_WORDS } });
    await user.click(screen.getByRole("button", { name: "Receber retorno" }));
    expect(await screen.findByRole("heading", { name: /Retorno da banca IA: Bom/ })).toBeInTheDocument();
    expect(api.calls(FEEDBACK)[0]?.body).toMatchObject({
      drill: "answer",
      question: "Como você verifica a aprendizagem?",
    });
  });

  it("falha ao pedir a pergunta mostra o erro em português", async () => {
    withTheme();
    const api = fakeApi({
      [QUESTION]: fail(503, "A banca IA não está disponível agora. Tente de novo em instantes."),
    });
    const { user } = await renderScreen("/treinos", { api });
    await user.click(screen.getByRole("button", { name: "Responder a banca · 2 min" }));
    await user.click(screen.getByRole("button", { name: "Receber uma pergunta da banca" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("A banca IA não está disponível");
  });
});
