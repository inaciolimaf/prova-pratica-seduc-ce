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
