import { screen, within } from "@testing-library/react";
import type { UserEvent } from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { fail, fakeApi } from "../helpers/api";
import { REFERENCES, SUGGESTION } from "../helpers/data";
import { renderScreen } from "../helpers/screen";

/** Opens a closed step from its row button, as the candidate does ("Abrir", or "Ver" once it is done). */
async function openStep(user: UserEvent, title: string) {
  if (screen.queryByRole("button", { name: `Fechar: ${title}` })) return;
  await user.click(
    screen.getByRole("button", { name: (name) => name === `Abrir: ${title}` || name === `Ver: ${title}` }),
  );
}

import { freshState, loadState, saveState } from "../../src/lib/store";

const SUGGEST = "POST /api/coach/plan-step";
const REFS = "GET /api/subjects/*/references";

/** A saved theme, so the wizard may ask for a suggestion. */
function withTheme() {
  saveState({ ...freshState(), themeLabel: "Tema 1 (2018)", theme: "Gêneros textuais" });
}

describe("Montar com ajuda", () => {
  it("pede sugestão, usa a sugestão e preenche o recorte", async () => {
    withTheme();
    const api = fakeApi({ [SUGGEST]: SUGGESTION });
    const { user } = await renderScreen("/simulado", { api });
    await openStep(user, "Plano de aula");
    await user.click(screen.getByRole("button", { name: "Montar com ajuda" }));
    expect(screen.getByText("Passo 1 de 6: Recorte")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Pedir sugestão" }));
    expect(await screen.findByText(SUGGESTION.suggestion)).toBeInTheDocument();
    expect(screen.getByText("Um recorte pequeno cabe nos 20 minutos.")).toBeInTheDocument();
    expect(api.calls(SUGGEST)[0]?.body).toMatchObject({ step: "cut", notes: "" });

    await user.click(screen.getByRole("button", { name: "Usar sugestão" }));
    expect(loadState().cut).toBe(SUGGESTION.suggestion);
    expect(screen.getByLabelText("Sua resposta")).toHaveValue(SUGGESTION.suggestion);
  });

  it("a resposta escrita vai como 'notas' e uma opção preenche o objetivo", async () => {
    withTheme();
    const api = fakeApi({ [SUGGEST]: SUGGESTION });
    const { user } = await renderScreen("/simulado", { api });
    await openStep(user, "Plano de aula");
    await user.click(screen.getByRole("button", { name: "Montar com ajuda" }));
    await user.click(screen.getByRole("button", { name: "Próximo" }));
    expect(screen.getByText("Passo 2 de 6: Objetivos")).toBeInTheDocument();

    await user.type(screen.getByLabelText("Sua resposta"), "Identificar uma receita");
    await user.click(screen.getByRole("button", { name: "Pedir sugestão" }));
    expect(await screen.findByText("Só a 2ª lei de Mendel.")).toBeInTheDocument();
    expect(api.calls(SUGGEST).at(-1)?.body).toMatchObject({
      step: "objectives",
      notes: "Identificar uma receita",
    });

    await user.click(screen.getByRole("button", { name: "Usar esta" }));
    expect(loadState().plan.objectives).toBe("Só a 2ª lei de Mendel.");
  });

  it("a referência escolhida da lista entra no plano, e 'Voltar' volta uma pergunta", async () => {
    withTheme();
    const api = fakeApi({ [REFS]: REFERENCES });
    const { user } = await renderScreen("/simulado", { api });
    await openStep(user, "Plano de aula");
    await user.click(screen.getByRole("button", { name: "Montar com ajuda" }));
    for (let step = 0; step < 5; step += 1) await user.click(screen.getByRole("button", { name: "Próximo" }));
    expect(screen.getByText("Passo 6 de 6: Indicações")).toBeInTheDocument();

    const list = screen.getByRole("region", { name: "Referências desta disciplina" });
    await user.click(
      await within(list).findByRole("button", { name: `Adicionar: ${REFERENCES[0]?.citation}` }),
    );
    expect(loadState().plan.references).toBe(REFERENCES[0]?.citation);

    await user.click(screen.getByRole("button", { name: "Voltar" }));
    expect(screen.getByText("Passo 5 de 6: Avaliação")).toBeInTheDocument();
  });

  it("uma falha da sugestão aparece em português, com 'Tentar de novo'", async () => {
    withTheme();
    const api = fakeApi({
      [SUGGEST]: fail(503, "A banca IA não está disponível agora. Tente de novo em instantes."),
    });
    const { user } = await renderScreen("/simulado", { api });
    await openStep(user, "Plano de aula");
    await user.click(screen.getByRole("button", { name: "Montar com ajuda" }));
    await user.click(screen.getByRole("button", { name: "Pedir sugestão" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("A banca IA não está disponível");
    expect(screen.getByRole("button", { name: "Tentar de novo" })).toBeInTheDocument();
  });

  it("sem tema, a sugestão fica desligada e o aviso diz o que fazer", async () => {
    const { user } = await renderScreen("/simulado");
    await openStep(user, "Plano de aula");
    await user.click(screen.getByRole("button", { name: "Montar com ajuda" }));
    expect(screen.getByRole("button", { name: "Pedir sugestão" })).toBeDisabled();
    expect(screen.getByText("Sorteie ou digite um tema primeiro.")).toBeInTheDocument();
  });

  it("'Ver o plano completo' volta ao modo livre, com o mesmo texto", async () => {
    withTheme();
    const { user } = await renderScreen("/simulado", { api: fakeApi({ [REFS]: REFERENCES }) });
    await openStep(user, "Plano de aula");
    await user.click(screen.getByRole("button", { name: "Montar com ajuda" }));
    await user.type(screen.getByLabelText("Sua resposta"), "Recorte escrito");
    for (let step = 0; step < 5; step += 1) await user.click(screen.getByRole("button", { name: "Próximo" }));
    await user.click(screen.getByRole("button", { name: "Ver o plano completo" }));
    expect(screen.getByRole("button", { name: "Escrever livremente" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByLabelText("Objetivos")).toBeInTheDocument();
    expect(loadState().cut).toBe("Recorte escrito");
  });
});
