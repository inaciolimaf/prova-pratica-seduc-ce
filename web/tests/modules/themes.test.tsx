import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { loadState, saveState, freshState } from "../../src/lib/store";
import { fail, fakeApi } from "../helpers/api";
import { renderScreen } from "../helpers/screen";

describe("Temas", () => {
  it("lista os temas de 2018 e o programa de 2026 da disciplina escolhida", async () => {
    await renderScreen("/temas");
    expect(screen.getByText("Gêneros textuais")).toBeInTheDocument();
    expect(screen.getByText("Leitura crítica")).toBeInTheDocument();
  });

  it("disciplina sem temas de 2018 avisa e mostra só o programa", async () => {
    const { user } = await renderScreen("/temas");
    await user.selectOptions(screen.getByLabelText("Disciplina"), "Língua Inglesa");
    expect(screen.getByText(/Em 2018 não houve AEE/)).toBeInTheDocument();
    expect(screen.getByText("Reading comprehension")).toBeInTheDocument();
  });

  it("'Ensaiar' leva o tema ao simulado, guardado neste navegador", async () => {
    const { user } = await renderScreen("/temas");
    await user.click(screen.getByRole("button", { name: "Ensaiar: Tema 2 (2018)" }));
    expect(await screen.findByRole("heading", { name: "Dê a aula. A banca IA avalia." })).toBeInTheDocument();
    expect(loadState()).toMatchObject({
      subject: "Língua Portuguesa",
      themeLabel: "Tema 2 (2018)",
      theme: "Coesão e coerência",
    });
  });

  it("a escolha da disciplina é guardada", async () => {
    const { user } = await renderScreen("/temas");
    await user.selectOptions(screen.getByLabelText("Disciplina"), "Língua Inglesa");
    expect(loadState().subject).toBe("Língua Inglesa");
  });

  it("falha ao carregar as disciplinas mostra o erro", async () => {
    const api = fakeApi({ "GET /api/subjects": fail(500, "Banco de temas fora do ar.") });
    await renderScreen("/temas", { api });
    expect(await screen.findByRole("alert")).toHaveTextContent("Banco de temas fora do ar.");
  });

  it("sem disciplinas: diz o que falta e oferece 'Tentar de novo'", async () => {
    const api = fakeApi({ "GET /api/subjects": [] });
    const { user } = await renderScreen("/temas", { api });
    expect(await screen.findByText("Nenhuma disciplina cadastrada.")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Tentar de novo" }));
    expect(api.calls("GET /api/subjects")).toHaveLength(2);
  });

  it("cada tema tem uma ação principal ('Ensaiar') e dois links discretos, sem botão sólido extra", async () => {
    await renderScreen("/temas");
    const rehearse = screen.getByRole("button", { name: "Ensaiar: Tema 2 (2018)" });
    expect(rehearse).toHaveTextContent("Coesão e coerência");
    expect(screen.queryByRole("button", { name: "Estudar: Tema 2 (2018)" })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Estudar: Tema 2 (2018)" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Aula modelo: Tema 2 (2018)" })).toBeInTheDocument();
  });

  it("o texto da tela não cita o número do subitem do edital", async () => {
    await renderScreen("/temas");
    expect(document.body.textContent ?? "").not.toMatch(/subitem/i);
  });

  it("abre com a disciplina já escolhida antes", async () => {
    saveState({ ...freshState(), subject: "Língua Inglesa" });
    await renderScreen("/temas");
    expect(screen.getByLabelText("Disciplina")).toHaveValue("Língua Inglesa");
  });
});

describe("Temas: 'Ensaiar' com plano escrito de outro tema", () => {
  it("pergunta antes de trocar, e 'Manter o meu plano' não troca", async () => {
    saveState({
      ...freshState(),
      subject: "Língua Portuguesa",
      themeLabel: "Tema 9 (2018)",
      theme: "Outro tema",
      plan: { objectives: "Meu", content: "", methodology: "", assessment: "", references: "" },
    });
    const { user } = await renderScreen("/temas");
    await user.click(screen.getByRole("button", { name: "Ensaiar: Tema 2 (2018)" }));
    await user.click(await screen.findByRole("button", { name: "Manter o meu plano" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(loadState()).toMatchObject({ theme: "Outro tema", plan: { objectives: "Meu" } });

    await user.click(screen.getByRole("button", { name: "Ensaiar: Tema 2 (2018)" }));
    await user.click(await screen.findByRole("button", { name: "Ensaiar sem o plano" }));
    expect(await screen.findByRole("heading", { name: "Dê a aula. A banca IA avalia." })).toBeInTheDocument();
    expect(loadState()).toMatchObject({ theme: "Coesão e coerência", plan: freshState().plan });
  });
});
