import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { fail, fakeApi } from "../helpers/api";
import { expectOneBoard, renderScreen } from "../helpers/screen";

describe("Como funciona", () => {
  it("mostra o edital, o barema de 2018 e os números de 2018 vindos da API", async () => {
    await renderScreen("/");
    expectOneBoard();
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("20 minutos de aula");
    expect(screen.getByRole("heading", { name: "O que o edital de 2026 já diz" })).toBeInTheDocument();
    const table = await screen.findByRole("table", { name: "Resultado de 2018 por disciplina" });
    const row = within(table).getByText("Língua Portuguesa").closest("tr") as HTMLElement;
    expect(within(row).getByText("3.966")).toBeInTheDocument();
    expect(within(row).getByText("5,2%")).toBeInTheDocument();
    expect(within(row).getByText("21,3 / 25")).toBeInTheDocument();
  });

  it("o dominante é a duração da aula, com o que ela significa", async () => {
    await renderScreen("/");
    const figure = document.querySelector(".dominant-figure") as HTMLElement;
    expect(figure).toHaveTextContent("20 minutos");
    expect(screen.getByText("de aula para a banca, depois 5 minutos de arguição.")).toBeInTheDocument();
  });

  it("não mostra série nem ano do ensino médio em nenhum texto", async () => {
    await renderScreen("/");
    await screen.findByRole("table", { name: "Resultado de 2018 por disciplina" });
    const text = document.body.textContent ?? "";
    expect(text).not.toMatch(/\d(º|°|ª)\s*ano/i);
    expect(text).not.toMatch(/série/i);
  });

  it("falha da API mostra o erro e 'Tentar de novo'", async () => {
    const api = fakeApi({ "GET /api/stats-2018": fail(503, "Estatísticas indisponíveis.") });
    const { user } = await renderScreen("/", { api });
    expect(await screen.findByRole("alert")).toHaveTextContent("Estatísticas indisponíveis.");
    await user.click(screen.getByRole("button", { name: "Tentar de novo" }));
  });
});
