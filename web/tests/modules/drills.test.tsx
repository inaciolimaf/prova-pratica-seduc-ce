import { act, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { fail, fakeApi } from "../helpers/api";
import { DRILL_FEEDBACK } from "../helpers/data";
import { expectOneBoard, renderScreen } from "../helpers/screen";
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

    expectOneBoard();
    expect(screen.getByRole("timer", { name: "Tempo restante" })).toHaveTextContent("03:00");
    expect(screen.getByText(/Este navegador não tem ditado/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Começar" }));
    fireEvent.change(screen.getByLabelText(/Sua fala/), { target: { value: THIRTY_WORDS } });

    act(() => vi.advanceTimersByTime(180_000));
    expect(await screen.findByRole("status")).toHaveTextContent("Tempo esgotado");
    expect(screen.getByRole("timer", { name: "Tempo restante" })).toHaveTextContent("00:00");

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
    expect(screen.getByText(/último resultado: Quase/)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Tentar de novo" }));
    expect(screen.queryByRole("heading", { name: /Retorno da banca IA/ })).not.toBeInTheDocument();
  });

  it("a banca recusa uma fala curta (422): a mensagem em português aparece", async () => {
    withTheme();
    const api = fakeApi({
      [FEEDBACK]: fail(422, "Fale pelo menos 25 palavras para receber um retorno útil."),
    });
    const { user } = await renderScreen("/treinos", { api });
    // The client keeps the server's 25 words; a longer answer that the server still refuses shows its message.
    fireEvent.change(screen.getByLabelText(/Sua fala/), { target: { value: THIRTY_WORDS } });
    await user.click(screen.getByRole("button", { name: "Receber retorno" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Fale pelo menos 25 palavras");
    expect(screen.getByRole("button", { name: "Tentar de novo" })).toBeInTheDocument();
  });

  it("menos de 25 palavras: 'Receber retorno' fica desligado e diz quantas faltam", async () => {
    withTheme();
    const api = fakeApi({ [FEEDBACK]: DRILL_FEEDBACK });
    const { user } = await renderScreen("/treinos", { api });
    await user.type(screen.getByLabelText(/Sua fala/), "Bom dia a todos");
    const send = screen.getByRole("button", { name: "Receber retorno" });
    expect(send).toBeDisabled();
    expect(screen.getByText("Faltam 21 palavras para receber o retorno.")).toBeInTheDocument();
    expect(send).toHaveAttribute("aria-describedby", "retorno-dica");
    expect(api.calls(FEEDBACK)).toHaveLength(0);
  });

  it("com 25 palavras, 'Receber retorno' está ligado", async () => {
    withTheme();
    await renderScreen("/treinos", { api: fakeApi({ [FEEDBACK]: DRILL_FEEDBACK }) });
    const twentyFive = Array.from({ length: 25 }, (_, i) => `p${i}`).join(" ");
    fireEvent.change(screen.getByLabelText(/Sua fala/), { target: { value: twentyFive } });
    expect(screen.getByRole("button", { name: "Receber retorno" })).toBeEnabled();
  });

  it("durante o treino não há retorno: 'Receber retorno' espera o treino parar", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    withTheme();
    const { user } = await renderScreen("/treinos", { api: fakeApi({ [FEEDBACK]: DRILL_FEEDBACK }) });
    await user.click(screen.getByRole("button", { name: "Começar" }));
    fireEvent.change(screen.getByLabelText(/Sua fala/), { target: { value: THIRTY_WORDS } });
    expect(screen.getByRole("button", { name: "Receber retorno" })).toBeDisabled();
    expect(screen.getByText("Pare o treino antes de receber o retorno.")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Parar agora" }));
    expect(screen.getByRole("button", { name: "Receber retorno" })).toBeEnabled();
  });

  it("o retorno aparece num papel do board, com o veredito em tinta da banca", async () => {
    withTheme();
    const { user } = await renderScreen("/treinos", { api: fakeApi({ [FEEDBACK]: DRILL_FEEDBACK }) });
    fireEvent.change(screen.getByLabelText(/Sua fala/), { target: { value: THIRTY_WORDS } });
    await user.click(screen.getByRole("button", { name: "Receber retorno" }));
    const sheet = await screen.findByRole("region", { name: /Retorno da banca IA: Quase/ });
    expect(sheet.closest("[data-board]")).not.toBeNull();
    expect(sheet.querySelector('[data-ink="panel"]')).toHaveTextContent("Quase");
  });

  it("'Parar agora' congela o relógio: a duração é a falada, e não aparece 'tempo esgotado'", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    withTheme();
    const api = fakeApi({ [FEEDBACK]: DRILL_FEEDBACK });
    const { user } = await renderScreen("/treinos", { api });
    await user.click(screen.getByRole("button", { name: "Começar" }));
    fireEvent.change(screen.getByLabelText(/Sua fala/), { target: { value: THIRTY_WORDS } });
    act(() => vi.advanceTimersByTime(60_000));
    await user.click(screen.getByRole("button", { name: "Parar agora" }));
    expect(screen.getByRole("timer", { name: "Tempo restante" })).toHaveTextContent("02:00");

    act(() => vi.advanceTimersByTime(120_000));
    expect(screen.getByRole("timer", { name: "Tempo restante" })).toHaveTextContent("02:00");
    expect(screen.queryByText(/Tempo esgotado/)).not.toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("Treino encerrado");

    await user.click(screen.getByRole("button", { name: "Receber retorno" }));
    expect(await screen.findByRole("region", { name: /Retorno da banca IA: Quase/ })).toBeInTheDocument();
    expect(api.calls(FEEDBACK)[0]?.body).toMatchObject({ durationSec: 60 });
    expect(loadState().drillResults.intro).toMatchObject({ durationSec: 60 });
  });

  it("sortear um tema no Treinos não mexe no tema do Simulado", async () => {
    saveState({
      ...freshState(),
      subject: "Matemática",
      themeLabel: "Tema 2 (2018)",
      theme: "Fração",
      cut: "Corte",
    });
    const { user } = await renderScreen("/treinos");
    await user.click(await screen.findByRole("button", { name: "Sortear um tema" }));
    expect(screen.getByRole("timer", { name: "Tempo restante" })).toBeInTheDocument();
    expect(loadState()).toMatchObject({
      subject: "Matemática",
      themeLabel: "Tema 2 (2018)",
      theme: "Fração",
    });
  });

  it("o treino manda o plano do Simulado só quando é do mesmo tema", async () => {
    const plan = {
      objectives: "Objetivo salvo",
      content: "",
      methodology: "",
      assessment: "",
      references: "",
    };
    saveState({
      ...freshState(),
      themeLabel: "Tema 1 (2018)",
      theme: "Tema que não está no banco",
      plan,
      cut: "C",
    });
    const api = fakeApi({ [FEEDBACK]: DRILL_FEEDBACK });
    const { user } = await renderScreen("/treinos", { api });
    await user.click(await screen.findByRole("button", { name: "Sortear um tema" }));
    fireEvent.change(screen.getByLabelText(/Sua fala/), { target: { value: THIRTY_WORDS } });
    await user.click(screen.getByRole("button", { name: "Receber retorno" }));
    await screen.findByRole("region", { name: /Retorno da banca IA/ });
    const body = api.calls(FEEDBACK)[0]?.body as { context: { plan: { objectives: string }; cut: string } };
    expect(body.context.plan.objectives).toBe("");
    expect(body.context.cut).toBe("");
  });

  it("sem fala nenhuma, 'Receber retorno' fica desligado", async () => {
    withTheme();
    await renderScreen("/treinos");
    expect(screen.getByRole("button", { name: "Receber retorno" })).toBeDisabled();
  });

  it("a parte escolhida é a dominante: o nome, o que ela serve, e a ação embaixo", async () => {
    withTheme();
    const { user } = await renderScreen("/treinos");
    const conclusion = screen.getByRole("button", { name: "Conclusão" });
    expect(conclusion).toHaveAttribute("aria-pressed", "false");
    await user.click(conclusion);
    expect(conclusion).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByText("Escolhido")).toBeInTheDocument();
    expect(
      screen.getByText("Feche a aula: resuma o que foi aprendido e diga como você verificou."),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Começar" })).toBeInTheDocument();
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
    await user.click(screen.getByRole("button", { name: "Responder a banca" }));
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
    await user.click(screen.getByRole("button", { name: "Responder a banca" }));
    await user.click(screen.getByRole("button", { name: "Receber uma pergunta da banca" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("A banca IA não está disponível");
  });
});
