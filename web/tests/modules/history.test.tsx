import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { freshState, saveState } from "../../src/lib/store";
import { expectOneBoard, renderScreen } from "../helpers/screen";

describe("Histórico", () => {
  it("sem ensaios: diz que nenhum foi avaliado ainda", async () => {
    await renderScreen("/historico");
    expectOneBoard();
    expect(screen.getByText("Nenhum ensaio avaliado ainda.")).toBeInTheDocument();
    expect(screen.getByText(/Faça o primeiro ensaio no Simulado/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ir para o Simulado" })).toHaveAttribute("href", "/simulado");
  });

  it("lista os ensaios guardados, o mais recente primeiro, com a nota", async () => {
    saveState({
      ...freshState(),
      history: [
        {
          when: "2026-12-22T12:00:00.000Z",
          subject: "Língua Portuguesa",
          theme: "Gêneros",
          score: 22.5,
          pedagogical: 6.5,
          specific: 16,
          focus: "Fechar a aula",
        },
        {
          when: "2026-12-20T12:00:00.000Z",
          subject: "Matemática",
          theme: "Equações",
          score: 13,
          pedagogical: 5,
          specific: 8,
          focus: "",
        },
      ],
    });
    await renderScreen("/historico");
    expectOneBoard();
    expect(screen.queryByText("Nenhum ensaio avaliado ainda.")).not.toBeInTheDocument();
    // The list is scoped by its name: the shell's navigation is a list too.
    const items = within(screen.getByRole("list", { name: "Ensaios guardados" })).getAllByRole("listitem");
    expect(items).toHaveLength(2);
    expect(items[0]).toHaveTextContent("Gêneros");
    expect(items[0]).toHaveTextContent("Língua Portuguesa.");
    expect(items[0]).toHaveTextContent("22,50");
    expect(items[0]).toHaveTextContent("Foco: Fechar a aula");
    expect(items[1]).toHaveTextContent("13,00");
  });

  it("o dominante é a melhor nota dos ensaios guardados", async () => {
    saveState({
      ...freshState(),
      history: [
        {
          when: "2026-12-20T12:00:00.000Z",
          subject: "Matemática",
          theme: "Equações",
          score: 13,
          pedagogical: 5,
          specific: 8,
          focus: "",
        },
        {
          when: "2026-12-22T12:00:00.000Z",
          subject: "Língua Portuguesa",
          theme: "Gêneros",
          score: 22.5,
          pedagogical: 6.5,
          specific: 16,
          focus: "",
        },
      ],
    });
    await renderScreen("/historico");
    const figure = document.querySelector(".dominant-figure") as HTMLElement;
    expect(figure).toHaveTextContent("22,50");
    expect(screen.getByText(/Melhor nota de 2 ensaios: Gêneros, Língua Portuguesa/)).toBeInTheDocument();
  });

  it("uma nota abaixo da mínima mostra a eliminação com a palavra, não só a cor", async () => {
    saveState({
      ...freshState(),
      history: [
        {
          when: "2026-12-20T12:00:00.000Z",
          subject: "Matemática",
          theme: "Equações",
          score: 10,
          pedagogical: 4,
          specific: 6,
          focus: "",
        },
      ],
    });
    await renderScreen("/historico");
    expect(screen.getByText("Eliminado")).toBeInTheDocument();
  });
});
