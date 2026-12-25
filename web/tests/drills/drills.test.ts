import { describe, expect, it } from "vitest";
import {
  appendSpoken,
  drawableTopics,
  drillInfo,
  lastResultText,
  spokenSeconds,
  wordCount,
} from "../../src/modules/drills/drills";

describe("treinos: regras puras", () => {
  it("conta palavras sem contar espaços a mais", () => {
    expect(wordCount("   ")).toBe(0);
    expect(wordCount("  uma  duas\ntrês ")).toBe(3);
  });

  it("uma frase ditada entra depois do texto, com um espaço", () => {
    expect(appendSpoken("", "oi")).toBe("oi");
    expect(appendSpoken("olá  ", "tudo bem")).toBe("olá tudo bem");
  });

  it("o tempo falado é o do treino menos o que resta no relógio", () => {
    expect(spokenSeconds(180, null)).toBe(0);
    expect(spokenSeconds(180, 0)).toBe(180);
    expect(spokenSeconds(300, 120)).toBe(180);
  });

  it("os quatro treinos têm a duração do edital de treino", () => {
    expect(["intro", "concept", "closing", "answer"].map((id) => drillInfo(id as never).minutes)).toEqual([
      3, 5, 3, 2,
    ]);
  });

  it("sem resultado, o treino diz que ainda não foi feito", () => {
    expect(lastResultText(undefined)).toBe("ainda não treinou.");
    expect(
      lastResultText({ when: "2026-12-23T17:05:00Z", verdict: "bom", nextTry: "x", durationSec: 90 }),
    ).toMatch(/^último resultado: Bom \(/);
  });

  it("o sorteio junta os temas de 2018 e os tópicos de 2026, com os rótulos", () => {
    const pool = drawableTopics({ themes2018: ["A"], syllabus2026: ["B", "C"] });
    expect(pool).toEqual([
      { label: "Tema 1 (2018)", text: "A" },
      { label: "Tópico 1 do programa 2026", text: "B" },
      { label: "Tópico 2 do programa 2026", text: "C" },
    ]);
  });
});
