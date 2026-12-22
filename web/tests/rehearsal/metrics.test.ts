import { describe, expect, it } from "vitest";
import { computeMetrics, FILLERS } from "../../src/modules/rehearsal/metrics";

describe("métricas locais da aula", () => {
  it("conta palavras sem os instantes", () => {
    const metrics = computeMetrics("[00:00] Olá turma, hoje\n[00:25] vamos estudar", null);
    expect(metrics.words).toBe(5);
    expect(metrics.wpm).toBeNull();
  });

  it("ritmo em palavras por minuto quando a duração é conhecida (acima de 30 segundos)", () => {
    const text = Array.from({ length: 120 }, () => "palavra").join(" ");
    expect(computeMetrics(text, 60).wpm).toBe(120);
    expect(computeMetrics(text, 30).wpm).toBeNull();
  });

  it("conta os vícios de linguagem da lista, do mais frequente ao menos", () => {
    const metrics = computeMetrics("né, então né tipo aí né é tipo", null);
    expect(metrics.fillers).toEqual([
      ["né", 3],
      ["tipo", 2],
      ["então", 1],
      ["aí", 1],
    ]);
    expect(metrics.fillerTotal).toBe(7);
  });

  it("só conta a aula atual, depois do último separador", () => {
    const metrics = computeMetrics("uma duas três\n\n--- novo ensaio ---\nquatro", null);
    expect(metrics.words).toBe(1);
  });

  it("a lista de vícios é a do legado", () => {
    expect(FILLERS).toContain("né");
    expect(FILLERS).toContain("ahn");
    expect(FILLERS).toHaveLength(13);
  });

  it("transcrição vazia não tem palavras nem vícios", () => {
    expect(computeMetrics("", null)).toEqual({ words: 0, wpm: null, fillers: [], fillerTotal: 0 });
  });
});
