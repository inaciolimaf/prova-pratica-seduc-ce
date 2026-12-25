import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { loadState, storeKeyFor } from "../../src/lib/store";
import { ACCOUNT, version1Copy } from "../helpers/data";
import { expectOneBoard, renderScreen } from "../helpers/screen";

describe("Primeiros passos", () => {
  it("é a primeira aba do cabeçalho e lista os sete passos na ordem", async () => {
    await renderScreen("/comecar");
    expectOneBoard();
    const nav = screen.getByRole("navigation", { name: "Seções" });
    expect(within(nav).getAllByRole("link")[0]).toHaveTextContent("Primeiros passos");
    expect(screen.getByRole("heading", { level: 1, name: "Primeiros passos" })).toBeInTheDocument();
    expect(screen.getAllByRole("checkbox")).toHaveLength(7);
    expect(screen.getByText("0 de 7 feitos. Próximo: Entenda a prova.")).toBeInTheDocument();
  });

  it("marcar um passo fica salvo neste navegador e muda o próximo", async () => {
    const { user } = await renderScreen("/comecar");
    await user.click(screen.getByRole("checkbox", { name: /1\. Entenda a prova/ }));
    expect(loadState().startingDone).toEqual(["explain"]);
    expect(screen.getByText("1 de 7 feitos. Próximo: Escolha sua disciplina e um tema.")).toBeInTheDocument();
    await user.click(screen.getByRole("checkbox", { name: /1\. Entenda a prova/ }));
    expect(loadState().startingDone).toEqual([]);
  });

  it("uma cópia antiga, sem os campos novos, abre com nada marcado", async () => {
    localStorage.setItem(storeKeyFor(ACCOUNT.id), JSON.stringify({ version: 1, data: version1Copy() }));
    await renderScreen("/comecar");
    expect(screen.getByText("0 de 7 feitos. Próximo: Entenda a prova.")).toBeInTheDocument();
  });

  it("traz as aulas curtas para quem nunca deu aula", async () => {
    await renderScreen("/comecar");
    expect(screen.getByRole("heading", { name: "O que é um plano de aula" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Como responder à banca" })).toBeInTheDocument();
  });

  it("o dominante é o próximo passo, e avança quando o passo é marcado", async () => {
    const { user } = await renderScreen("/comecar");
    expect(screen.getByText("Passo 1 de 7")).toBeInTheDocument();
    expect(screen.getByText("Entenda a prova")).toBeInTheDocument();
    await user.click(screen.getByRole("checkbox", { name: /1\. Entenda a prova/ }));
    expect(screen.getByText("Passo 2 de 7")).toBeInTheDocument();
    expect(screen.getByText("Escolha sua disciplina e um tema")).toBeInTheDocument();
  });

  it("um passo leva à tela certa", async () => {
    await renderScreen("/comecar");
    expect(screen.getByRole("link", { name: "Montar meu plano" })).toHaveAttribute("href", "/simulado");
  });
});
