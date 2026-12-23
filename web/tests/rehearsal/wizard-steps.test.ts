import { describe, expect, it } from "vitest";
import { appendLine, wizardPatch, wizardValue, WIZARD_STEPS } from "../../src/modules/rehearsal/wizardSteps";
import { freshState } from "../../src/lib/store";

describe("assistente do plano", () => {
  it("são seis perguntas, na ordem do plano, com explicação e exemplo", () => {
    expect(WIZARD_STEPS.map((step) => step.id)).toEqual([
      "cut",
      "objectives",
      "content",
      "methodology",
      "assessment",
      "references",
    ]);
    for (const step of WIZARD_STEPS) {
      expect(step.explanation.length).toBeGreaterThan(10);
      expect(step.example.length).toBeGreaterThan(5);
    }
  });

  it("o recorte é o campo do recorte; as outras são campos do plano", () => {
    const state = { ...freshState(), cut: "recorte", plan: { ...freshState().plan, objectives: "obj" } };
    expect(wizardValue(state, "cut")).toBe("recorte");
    expect(wizardValue(state, "objectives")).toBe("obj");
    const patch = wizardPatch("cut", "novo") as { cut: string };
    expect(patch).toEqual({ cut: "novo" });
    const planPatch = wizardPatch("content", "conteúdo") as (prev: typeof state) => {
      plan: { content: string };
    };
    expect(planPatch(state).plan.content).toBe("conteúdo");
  });

  it("uma referência entra numa linha própria, depois do que já foi escrito", () => {
    expect(appendLine("", "A.")).toBe("A.");
    expect(appendLine("Primeira  \n", "B.")).toBe("Primeira\nB.");
  });
});

describe("assistente: a mesma citação não entra duas vezes, e os exemplos são neutros", () => {
  it("'appendLine' não acrescenta uma linha que o texto já tem", () => {
    const once = appendLine("", "A. Livro, 2008.");
    expect(appendLine(once, "A. Livro, 2008.")).toBe(once);
    expect(appendLine("Outra\nA. Livro, 2008.  ", "A. Livro, 2008.")).toBe("Outra\nA. Livro, 2008.  ");
  });

  it("nenhum exemplo fala de uma disciplina só", () => {
    for (const step of WIZARD_STEPS) {
      expect(step.example).not.toMatch(/Biolog|Mendel|ervilh|Punnett|Matemátic|Portugu/);
    }
  });
});
