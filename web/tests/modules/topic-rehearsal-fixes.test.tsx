import { screen, within } from "@testing-library/react";
import type { UserEvent } from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { fail, fakeApi, notGenerated } from "../helpers/api";
import { STUDY } from "../helpers/data";
import { renderScreen } from "../helpers/screen";

/** Opens a closed step from its row button, as the candidate does ("Abrir", or "Ver" once it is done). */
async function openStep(user: UserEvent, title: string) {
  if (screen.queryByRole("button", { name: `Fechar: ${title}` })) return;
  await user.click(
    screen.getByRole("button", { name: (name) => name === `Abrir: ${title}` || name === `Ver: ${title}` }),
  );
}

const TOPIC = "/temas/L%C3%ADngua%20Portuguesa/t2018/0";

/**
 * The solid primary buttons a person can see: a screen should have at most one (craft.md, "Controls"). A closed
 * confirmation dialog keeps its buttons in the page, hidden, so those do not count.
 */
function solidPrimaries(): HTMLElement[] {
  return Array.from(document.querySelectorAll<HTMLElement>('[data-variant="primary"]')).filter(
    (el) => !el.closest("dialog:not([open])"),
  );
}

describe("Onde estudar: referências sem citação", () => {
  it("não mostra marcador vazio e lista só as referências com texto", async () => {
    const guide = {
      ...STUDY,
      references: [
        { id: "vazia", citation: "   " },
        { id: "marcuschi-2008", citation: "MARCUSCHI, L. A. Gêneros textuais. Parábola, 2008." },
      ],
    };
    const api = fakeApi({ ["GET /api/topics/*/*/*/study"]: guide });
    await renderScreen(TOPIC, { api });
    const section = (await screen.findByRole("heading", { name: "Onde estudar" })).closest("section");
    expect(section).not.toBeNull();
    const items = within(section as HTMLElement).getAllByRole("listitem");
    expect(items).toHaveLength(1);
    expect(items[0]).toHaveTextContent("MARCUSCHI, L. A.");
  });

  it("sem nenhuma referência com texto diz isso em vez de uma lista vazia", async () => {
    const guide = { ...STUDY, references: [{ id: "vazia", citation: "" }] };
    const api = fakeApi({ ["GET /api/topics/*/*/*/study"]: guide });
    await renderScreen(TOPIC, { api });
    const section = (await screen.findByRole("heading", { name: "Onde estudar" })).closest("section");
    expect(within(section as HTMLElement).queryByRole("list")).toBeNull();
    expect(
      within(section as HTMLElement).getByText("Nenhuma indicação de estudo para este tema ainda."),
    ).toBeVisible();
  });
});

describe("Falha ao gerar a explicação", () => {
  it("o erro substitui o estado vazio: a tela não diz 'não foi gerada' ao lado do erro", async () => {
    const api = fakeApi({
      ["GET /api/topics/*/*/*/study"]: notGenerated(),
      ["POST /api/topics/*/*/*/study"]: fail(
        502,
        "A IA não respondeu a tempo. Tente de novo em alguns instantes.",
      ),
    });
    const { user } = await renderScreen(TOPIC, { api });
    await user.click(await screen.findByRole("button", { name: "Gerar explicação" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("A IA não respondeu a tempo");
    expect(screen.queryByText("Esta parte ainda não foi gerada.")).toBeNull();
    expect(screen.getByRole("button", { name: "Tentar de novo" })).toBeInTheDocument();
  });
});

describe("Uma ação sólida por tela", () => {
  it("Estudar: 'Gerar explicação' é o único botão sólido", async () => {
    const api = fakeApi({ ["GET /api/topics/*/*/*/study"]: notGenerated() });
    await renderScreen(TOPIC, { api });
    await screen.findByRole("button", { name: "Gerar explicação" });
    expect(solidPrimaries()).toHaveLength(1);
    expect(solidPrimaries()[0]).toHaveTextContent("Gerar explicação");
  });

  it("Estudar com a explicação pronta: nenhum botão sólido na tela", async () => {
    const api = fakeApi({ ["GET /api/topics/*/*/*/study"]: STUDY });
    await renderScreen(TOPIC, { api });
    await screen.findByRole("heading", { name: "O essencial" });
    expect(solidPrimaries()).toHaveLength(0);
  });

  it("a aba marcada não usa o preenchimento sólido do botão primário", async () => {
    const api = fakeApi({ ["GET /api/topics/*/*/*/study"]: STUDY });
    await renderScreen(TOPIC, { api });
    const tab = await screen.findByRole("link", { name: "Estudo" });
    expect(tab).toHaveAttribute("aria-current", "page");
    expect(tab.className).not.toMatch(/(^|\s)bg-marker\s/);
  });

  it("Simulado ao abrir: só 'Sortear tema de 2018' é sólido", async () => {
    await renderScreen("/simulado");
    expect(await screen.findByRole("button", { name: "Sortear tema de 2018" })).toBeInTheDocument();
    expect(solidPrimaries()).toHaveLength(1);
    expect(solidPrimaries()[0]).toHaveTextContent("Sortear tema de 2018");
  });
});

describe("Simulado: o plano numa folha, e os passos", () => {
  it("os campos do plano ficam numa folha, e o que foi digitado continua lá ao fechar e abrir o passo", async () => {
    const { user } = await renderScreen("/simulado");
    await openStep(user, "Plano de aula");
    await user.type(screen.getByLabelText("Objetivos"), "Identificar o gênero");
    await user.click(screen.getByRole("button", { name: "Fechar: Plano de aula" }));
    expect(screen.queryByLabelText("Objetivos")).toBeNull();
    await openStep(user, "Plano de aula");
    expect(screen.getByLabelText("Objetivos")).toHaveValue("Identificar o gênero");
  });

  it("o modo escolhido aparece como marcado sem o preenchimento sólido", async () => {
    const { user } = await renderScreen("/simulado");
    await openStep(user, "Plano de aula");
    const help = screen.getByRole("button", { name: "Montar com ajuda" });
    await user.click(help);
    expect(help).toHaveAttribute("aria-pressed", "true");
    expect(help.className).not.toMatch(/(^|\s)bg-marker\s/);
    expect(screen.getByRole("button", { name: "Escrever livremente" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
  });
});
