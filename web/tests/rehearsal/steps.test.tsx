import { screen, within } from "@testing-library/react";
import { describe, expect, it, vi, beforeEach } from "vitest";
import { freshState } from "../../src/lib/store";
import { nextStep } from "../../src/modules/rehearsal/steps";
import { stepStatuses } from "../../src/modules/rehearsal/stepStatus";
import { EVALUATION } from "../helpers/data";
import { renderScreen } from "../helpers/screen";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0);
});

function openButtons(): HTMLElement[] {
  return Array.from(document.querySelectorAll<HTMLElement>('.steps button[aria-expanded="true"]'));
}

describe("nextStep: a passo por vez, na ordem do simulado", () => {
  it("começa pelo tema, depois o plano, a aula, a arguição e o resultado", () => {
    expect(nextStep(freshState())).toBe("theme");
    const drawn = { ...freshState(), theme: "Gêneros", themeLabel: "Tema 1 (2018)" };
    expect(nextStep(drawn)).toBe("plan");
    const planned = { ...drawn, plan: { ...drawn.plan, objectives: "Identificar" } };
    expect(nextStep(planned)).toBe("lesson");
    const taught = { ...planned, durationSec: 600 };
    expect(nextStep(taught)).toBe("questions");
    const asked = { ...taught, questions: [{ who: "Pedagogo", question: "Como?", answer: "" }] };
    expect(nextStep(asked)).toBe("result");
    expect(nextStep({ ...asked, lastEvaluation: EVALUATION })).toBeNull();
  });
});

describe("stepStatuses: o tick e a linha escrita de cada passo", () => {
  it("resume o tema, o plano, a aula, a arguição e a nota", () => {
    const state = {
      ...freshState(),
      theme: "Gêneros",
      plan: { objectives: "a", content: "b", methodology: "", assessment: "", references: "" },
      durationSec: 1080,
      questions: [
        { who: "P", question: "1?", answer: "sim" },
        { who: "Q", question: "2?", answer: "" },
        { who: "R", question: "3?", answer: "" },
      ],
      lastEvaluation: EVALUATION,
    };
    const status = stepStatuses(state, false);
    expect(status.theme).toEqual({ done: true, summary: "Gêneros" });
    expect(status.plan).toEqual({ done: false, summary: "plano: 2 de 5 campos" });
    expect(status.lesson).toEqual({ done: true, summary: "aula de 18 min" });
    expect(status.questions).toEqual({ done: false, summary: "1 de 3 respondidas" });
    expect(status.result.done).toBe(true);
  });
});

describe("Simulado: os passos abrem um de cada vez", () => {
  it("só um passo fica aberto, e é o próximo", async () => {
    await renderScreen("/simulado");
    expect(openButtons()).toHaveLength(1);
    expect(screen.getByRole("button", { name: "Fechar: Sorteio do tema" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
    expect(screen.getByRole("button", { name: "Abrir: Plano de aula" })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
  });

  it("depois de sortear o tema, o plano abre por padrão e o tema fica fechado com o seu texto", async () => {
    const { user } = await renderScreen("/simulado");
    await user.click(screen.getByRole("button", { name: "Sortear tema de 2018" }));
    expect(screen.getByRole("button", { name: "Fechar: Plano de aula" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
    expect(openButtons()).toHaveLength(1);
    const theme = screen.getByRole("button", { name: "Ver: Sorteio do tema" });
    expect(theme).toHaveAttribute("aria-expanded", "false");
    expect(document.querySelector(".steps .step .step-tick")).not.toBeNull();
    expect(within(theme.closest("li") as HTMLElement).getByText("Gêneros textuais")).toBeInTheDocument();
  });

  it("abrir um passo fechado mostra o conteúdo, e o que foi digitado antes continua lá", async () => {
    const { user } = await renderScreen("/simulado");
    await user.click(screen.getByRole("button", { name: "Sortear tema de 2018" }));
    await user.type(screen.getByLabelText("Objetivos"), "Identificar o gênero");
    await user.click(screen.getByRole("button", { name: "Ver: Sorteio do tema" }));
    expect(screen.queryByLabelText("Objetivos")).toBeNull();
    expect(screen.getByLabelText("Tema sorteado")).toHaveValue("Gêneros textuais");
    expect(openButtons()).toHaveLength(1);

    await user.click(screen.getByRole("button", { name: "Abrir: Plano de aula" }));
    expect(screen.getByLabelText("Objetivos")).toHaveValue("Identificar o gênero");
  });

  it("a folha do plano traz o título 'Plano de aula' e o ímã azul", async () => {
    const { user } = await renderScreen("/simulado");
    await user.click(screen.getByRole("button", { name: "Sortear tema de 2018" }));
    const sheet = document.querySelector(".sheet");
    expect(sheet).toHaveAttribute("data-magnet", "blue");
    expect(sheet?.querySelector("h2")).toHaveTextContent("Plano de aula");
  });
});
