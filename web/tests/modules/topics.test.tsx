import { act, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { fail, fakeApi, notGenerated } from "../helpers/api";
import { LESSON, STUDY } from "../helpers/data";
import { expectOneBoard, renderScreen } from "../helpers/screen";
import { loadState } from "../../src/lib/store";

/** A promise the test resolves itself, to look at the screen while the model works. */
function deferred<T>() {
  let resolve: (value: T) => void = () => {};
  const promise = new Promise<T>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

const TOPIC = "/temas/L%C3%ADngua%20Portuguesa/t2018/0";

describe("Estudar um tema", () => {
  it("sem explicação gerada: oferece gerar, gera e mostra o guia", async () => {
    const held = deferred<typeof STUDY>();
    const api = fakeApi({
      ["GET /api/topics/*/*/*/study"]: notGenerated(),
      ["POST /api/topics/*/*/*/study"]: () => held.promise,
    });
    const { user } = await renderScreen(TOPIC, { api });
    await user.click(await screen.findByRole("button", { name: "Gerar explicação" }));
    expect(await screen.findByText(/A IA está preparando… leva até 1 minuto/)).toBeInTheDocument();
    await act(async () => held.resolve(STUDY));
    expect(await screen.findByRole("heading", { name: "O essencial" })).toBeInTheDocument();
    expectOneBoard();
    expect(screen.getByText("Gênero textual")).toBeInTheDocument();
    expect(screen.getByText("Confundir gênero com tipo textual.")).toBeInTheDocument();
    expect(api.calls("POST /api/topics/*/*/*/study" as never)).toHaveLength(1);
  });

  it("perguntas prováveis trazem a resposta só ao clicar", async () => {
    const api = fakeApi({ ["GET /api/topics/*/*/*/study"]: STUDY });
    const { user } = await renderScreen(TOPIC, { api });
    const question = await screen.findByText("O que é um gênero textual?");
    const details = question.closest("details");
    expect(details).not.toHaveAttribute("open");
    await user.click(question);
    expect(details).toHaveAttribute("open");
    expect(screen.getByText("Uma forma de texto ligada a uma função social.")).toBeVisible();
  });

  it("guia já gerado abre direto, sem gerar de novo", async () => {
    const api = fakeApi({ ["GET /api/topics/*/*/*/study"]: STUDY });
    await renderScreen(TOPIC, { api });
    expect(await screen.findByRole("heading", { name: "Erros comuns" })).toBeInTheDocument();
    expect(api.calls("POST /api/topics/*/*/*/study" as never)).toHaveLength(0);
  });

  it("falha ao gerar: mostra o detalhe em português e deixa tentar de novo", async () => {
    const api = fakeApi({
      ["GET /api/topics/*/*/*/study"]: notGenerated(),
      ["POST /api/topics/*/*/*/study"]: fail(502, "A resposta veio num formato inesperado. Clique de novo."),
    });
    const { user } = await renderScreen(TOPIC, { api });
    await user.click(await screen.findByRole("button", { name: "Gerar explicação" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("A resposta veio num formato inesperado");
    expect(screen.getByRole("button", { name: "Tentar de novo" })).toBeInTheDocument();
  });

  it("falha ao ler o guia mostra o erro com 'Tentar de novo'", async () => {
    const api = fakeApi({ ["GET /api/topics/*/*/*/study"]: fail(500, "Banco de temas fora do ar.") });
    await renderScreen(TOPIC, { api });
    expect(await screen.findByRole("alert")).toHaveTextContent("Banco de temas fora do ar.");
  });

  it("'Ensaiar este tema' leva o tema ao simulado", async () => {
    const api = fakeApi({ ["GET /api/topics/*/*/*/study"]: STUDY });
    const { user } = await renderScreen(TOPIC, { api });
    await user.click(await screen.findByRole("button", { name: "Ensaiar este tema" }));
    expect(await screen.findByRole("heading", { name: "Dê a aula. A banca IA avalia." })).toBeInTheDocument();
    expect(loadState()).toMatchObject({
      subject: "Língua Portuguesa",
      themeLabel: "Tema 1 (2018)",
      theme: "Gêneros textuais",
    });
  });

  it("um tema que não existe no catálogo diz isso", async () => {
    await renderScreen("/temas/L%C3%ADngua%20Portuguesa/t2018/99");
    expect(await screen.findByRole("heading", { name: "Tema não encontrado" })).toBeInTheDocument();
  });
});

describe("Aula modelo", () => {
  it("gera, mostra o roteiro e manda o plano para o simulado", async () => {
    const api = fakeApi({
      ["GET /api/topics/*/*/*/model-lesson"]: notGenerated(),
      ["POST /api/topics/*/*/*/model-lesson"]: LESSON,
    });
    const { user } = await renderScreen(`${TOPIC}?view=aula`, { api });
    await user.click(await screen.findByRole("button", { name: "Gerar aula modelo" }));
    expect(await screen.findByRole("heading", { name: "Roteiro minuto a minuto" })).toBeInTheDocument();
    expectOneBoard();
    expect(screen.getByText("Hoje vamos ler uma receita.")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "O quadro no fim da aula" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Usar este plano no simulado" }));
    expect(await screen.findByRole("heading", { name: "Dê a aula. A banca IA avalia." })).toBeInTheDocument();
    expect(loadState()).toMatchObject({
      cut: "Só o gênero receita, com um exemplo.",
      plan: LESSON.plan,
      theme: "Gêneros textuais",
    });
  });

  it("a aba 'Aula modelo' é a marcada quando a URL pede a aula", async () => {
    const api = fakeApi({ ["GET /api/topics/*/*/*/model-lesson"]: LESSON });
    await renderScreen(`${TOPIC}?view=aula`, { api });
    expect(await screen.findByRole("link", { name: "Aula modelo" })).toHaveAttribute("aria-current", "page");
    expect(await screen.findByText("Hoje vamos ler uma receita.")).toBeInTheDocument();
  });
});
