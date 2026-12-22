import { describe, expect, it } from "vitest";
import { clampGrade, historyEntry, summarize } from "../../src/modules/rehearsal/evaluation";
import { freshState } from "../../src/lib/store";
import { EVALUATION } from "../helpers/data";

describe("notas", () => {
  it("cada nota fica dentro da faixa do aspecto e tem duas casas", () => {
    expect(clampGrade(2, 1.5)).toBe(1.5);
    expect(clampGrade(-1, 3.5)).toBe(0);
    expect(clampGrade(1.234, 1.5)).toBe(1.23);
    expect(clampGrade(Number.NaN, 1.5)).toBe(0);
  });
});

describe("resumo da avaliação", () => {
  it("mostra a nota e os totais que o servidor mandou, sem recalcular", () => {
    const summary = summarize({ ...EVALUATION, score: 17.25, pedagogicalTotal: 5, specificTotal: 12.25 });
    expect(summary.score).toBe(17.25);
    expect(summary.pedagogical).toBe(5);
    expect(summary.specific).toBe(12.25);
    expect(summary.estimate2026).toBeCloseTo(27.6);
    expect(summary.eliminated).toBe(false);
    expect(summary.belowTarget).toBe(true);
  });

  it("elimina quando o servidor diz que eliminou", () => {
    expect(summarize({ ...EVALUATION, eliminated: true }).eliminated).toBe(true);
  });

  it("acima da mediana de 2018 não está abaixo do alvo", () => {
    expect(summarize({ ...EVALUATION, score: 22 }).belowTarget).toBe(false);
  });
});

describe("entrada do histórico", () => {
  it("guarda a nota, o foco e o tema cortados no tamanho", () => {
    const state = { ...freshState(), theme: "t".repeat(200), subject: "Língua Inglesa" };
    const entry = historyEntry(
      state,
      { ...EVALUATION, nextRehearsal: "f".repeat(300) },
      new Date("2026-12-22T10:00:00Z"),
    );
    expect(entry.when).toBe("2026-12-22T10:00:00.000Z");
    expect(entry.theme).toHaveLength(140);
    expect(entry.focus).toHaveLength(240);
    expect(entry.score).toBe(18.5);
    expect(entry.subject).toBe("Língua Inglesa");
  });
});
