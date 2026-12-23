import { describe, expect, it } from "vitest";
import { nextStep, setStepDone, STARTING_STEPS } from "../../src/modules/start/steps";
import { MINI_LESSONS } from "../../src/modules/start/lessons";

describe("Primeiros passos", () => {
  it("são sete passos, e cada um leva a uma tela do app", () => {
    expect(STARTING_STEPS).toHaveLength(7);
    expect(STARTING_STEPS.map((step) => step.to)).toEqual([
      "/",
      "/temas",
      "/temas",
      "/temas",
      "/simulado",
      "/treinos",
      "/simulado",
    ]);
  });

  it("marcar e desmarcar mantém a ordem dos passos, sem repetir", () => {
    const once = setStepDone([], "lesson", true);
    const twice = setStepDone(once, "explain", true);
    expect(twice).toEqual(["explain", "lesson"]);
    expect(setStepDone(twice, "explain", true)).toEqual(["explain", "lesson"]);
    expect(setStepDone(twice, "lesson", false)).toEqual(["explain"]);
  });

  it("o próximo passo é o primeiro sem marca; nenhum quando todos estão feitos", () => {
    expect(nextStep([])?.id).toBe("explain");
    expect(nextStep(["explain", "choose"])?.id).toBe("study");
    expect(nextStep(STARTING_STEPS.map((step) => step.id))).toBeNull();
  });

  it("as aulas curtas cobrem o plano, os verbos, o quadro, a voz, os 20 minutos e a banca", () => {
    expect(MINI_LESSONS.map((lesson) => lesson.title)).toEqual([
      "O que é um plano de aula",
      "Verbos que se observam",
      "O quadro em três áreas",
      "Voz, postura e olhar",
      "Como usar os 20 minutos",
      "Como responder à banca",
    ]);
  });
});
