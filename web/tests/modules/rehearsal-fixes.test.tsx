import { screen, waitFor, within } from "@testing-library/react";
import type { UserEvent } from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { freshState, loadState, saveState } from "../../src/lib/store";
import { fakeApi, streamed } from "../helpers/api";
import { EVALUATION, REFERENCES } from "../helpers/data";
import { renderScreen } from "../helpers/screen";

/** Opens a closed step from its row button, as the candidate does ("Abrir", or "Ver" once it is done). */
async function openStep(user: UserEvent, title: string) {
  if (screen.queryByRole("button", { name: `Fechar: ${title}` })) return;
  await user.click(
    screen.getByRole("button", { name: (name) => name === `Abrir: ${title}` || name === `Ver: ${title}` }),
  );
}

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0);
});

/** A rehearsal with a theme, a cut, a plan and a finished result, as a candidate leaves it. */
function withWork() {
  saveState({
    ...freshState(),
    subject: "Língua Portuguesa",
    themeLabel: "Tema 1 (2018)",
    theme: "Gêneros textuais",
    cut: "Só o gênero receita",
    plan: { objectives: "Objetivo", content: "", methodology: "", assessment: "", references: "" },
    transcript: "uma aula inteira",
    lastEvaluation: EVALUATION,
  });
}

describe("Simulado: trocar o tema não deixa o resultado do outro", () => {
  it("sortear outro tema zera a avaliação, a transcrição e as perguntas do tema anterior", async () => {
    withWork();
    const { user } = await renderScreen("/simulado");
    await user.click(screen.getByRole("button", { name: "Sortear tema de 2018" }));
    expect(loadState()).toMatchObject({ themeLabel: "Tema 1 (2018)", transcript: "", lastEvaluation: null });
  });

  it("trocar a disciplina limpa o tema digitado, e não só o rótulo", async () => {
    withWork();
    const { user } = await renderScreen("/simulado");
    await openStep(user, "Sorteio do tema");
    await user.selectOptions(screen.getByLabelText("Disciplina"), "Língua Inglesa");
    expect(loadState()).toMatchObject({
      subject: "Língua Inglesa",
      themeLabel: "",
      theme: "",
      lastEvaluation: null,
    });
    expect(screen.getByLabelText("Tema sorteado")).toHaveValue("");
  });

  it("digitar sobre um tema sorteado zera o resultado", async () => {
    withWork();
    const { user } = await renderScreen("/simulado");
    await openStep(user, "Sorteio do tema");
    await user.type(screen.getByLabelText("Tema sorteado"), "x");
    expect(loadState()).toMatchObject({ theme: "Gêneros textuaisx", transcript: "", lastEvaluation: null });
  });

  it("editar um tema digitado mantém o resultado", async () => {
    saveState({ ...freshState(), theme: "Tema digitado", transcript: "fala", lastEvaluation: EVALUATION });
    const { user } = await renderScreen("/simulado");
    await openStep(user, "Sorteio do tema");
    await user.type(screen.getByLabelText("Tema sorteado"), "!");
    expect(loadState()).toMatchObject({
      theme: "Tema digitado!",
      transcript: "fala",
      lastEvaluation: EVALUATION,
    });
  });
});

describe("Montar com ajuda: a pergunta sobrevive à troca de modo", () => {
  it("voltar ao modo de ajuda abre na mesma pergunta", async () => {
    saveState({ ...freshState(), themeLabel: "Tema 1 (2018)", theme: "Gêneros textuais" });
    const { user } = await renderScreen("/simulado");
    await openStep(user, "Plano de aula");
    await user.click(screen.getByRole("button", { name: "Montar com ajuda" }));
    await user.click(screen.getByRole("button", { name: "Próximo" }));
    await user.click(screen.getByRole("button", { name: "Próximo" }));
    expect(screen.getByText("Passo 3 de 6: Conteúdo")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Escrever livremente" }));
    await openStep(user, "Plano de aula");
    await user.click(screen.getByRole("button", { name: "Montar com ajuda" }));
    expect(screen.getByText("Passo 3 de 6: Conteúdo")).toBeInTheDocument();
  });

  it("'Próximo' move o foco para a pergunta nova", async () => {
    saveState({ ...freshState(), themeLabel: "Tema 1 (2018)", theme: "Gêneros textuais" });
    const { user } = await renderScreen("/simulado");
    await openStep(user, "Plano de aula");
    await user.click(screen.getByRole("button", { name: "Montar com ajuda" }));
    await user.click(screen.getByRole("button", { name: "Próximo" }));
    expect(screen.getByRole("heading", { name: "Objetivos" })).toHaveFocus();
  });

  it("uma referência já adicionada não entra duas vezes", async () => {
    saveState({ ...freshState(), themeLabel: "Tema 1 (2018)", theme: "Gêneros textuais" });
    const api = fakeApi({ "GET /api/subjects/*/references": REFERENCES });
    const { user } = await renderScreen("/simulado", { api });
    await openStep(user, "Plano de aula");
    await user.click(screen.getByRole("button", { name: "Montar com ajuda" }));
    for (let step = 0; step < 5; step += 1) await user.click(screen.getByRole("button", { name: "Próximo" }));
    const add = await screen.findByRole("button", { name: `Adicionar: ${REFERENCES[0]?.citation}` });
    await user.click(add);
    await user.click(add);
    const field = screen.getByLabelText("Sua resposta") as HTMLTextAreaElement;
    expect(field.value.split("\n").filter((line) => line === REFERENCES[0]?.citation)).toHaveLength(1);
  });
});

describe("Revisão da banca: o fim do parecer é anunciado", () => {
  it("o texto do parecer não é região viva; o fim vai para uma região de estado", async () => {
    const api = fakeApi({ "POST /api/panel/plan-review": streamed(["O plano ", "está claro."]) });
    const { user } = await renderScreen("/simulado", { api });
    await user.click(screen.getByRole("button", { name: "Sortear tema de 2018" }));
    await user.click(screen.getByRole("button", { name: "Revisar o plano com a banca" }));
    const text = await screen.findByText("O plano está claro.");
    expect(text).not.toHaveAttribute("aria-live");
    await waitFor(() =>
      expect(screen.getByText("A banca terminou o parecer.")).toHaveAttribute("role", "status"),
    );
  });
});

describe("Simulado: textos de leigo", () => {
  it("explica arguição e barema na primeira tela", async () => {
    await renderScreen("/simulado");
    const intro = document.querySelector(".ledge-text");
    expect(intro).toHaveTextContent("a arguição (as perguntas que a banca faz depois da aula)");
    expect(intro).toHaveTextContent("o barema (a tabela de critérios da CEV/UECE");
  });

  it("os exemplos do assistente não são de uma disciplina só", async () => {
    saveState({ ...freshState(), themeLabel: "Tema 1 (2018)", theme: "Gêneros textuais" });
    const api = fakeApi({ "GET /api/subjects/*/references": REFERENCES });
    const { user } = await renderScreen("/simulado", { api });
    await openStep(user, "Plano de aula");
    await user.click(screen.getByRole("button", { name: "Montar com ajuda" }));
    const example = () => screen.getByText(/^Exemplo:/).textContent ?? "";
    expect(example()).not.toMatch(/Biolog|Mendel|ervilh|Punnett/);
    const seen: string[] = [example()];
    for (let step = 0; step < 5; step += 1) {
      await user.click(screen.getByRole("button", { name: "Próximo" }));
      seen.push(example());
    }
    expect(new Set(seen).size).toBe(6);
    expect(within(document.body).queryByText(/Biologia/)).not.toBeInTheDocument();
  });
});
