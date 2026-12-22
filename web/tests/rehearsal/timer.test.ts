import { describe, expect, it } from "vitest";
import { clockLabel, elapsedSince, formatClock, LESSON_LIMIT_SEC } from "../../src/modules/rehearsal/timer";

describe("formatação do cronômetro", () => {
  it("segundos viram mm:ss com zeros à esquerda", () => {
    expect(formatClock(0)).toBe("00:00");
    expect(formatClock(65)).toBe("01:05");
    expect(formatClock(1200)).toBe("20:00");
  });

  it("valores negativos e frações viram zero e segundos inteiros", () => {
    expect(formatClock(-5)).toBe("00:00");
    expect(formatClock(59.9)).toBe("00:59");
  });

  it("tempo decorrido nunca é negativo", () => {
    expect(elapsedSince(1000, 3500)).toBe(2);
    expect(elapsedSince(5000, 1000)).toBe(0);
  });
});

describe("texto do relógio", () => {
  it("durante a aula sem o cronômetro: escondido, como na prova", () => {
    const clock = clockLabel({ running: true, showTimer: false, elapsedSec: 30, durationSec: null });
    expect(clock.hidden).toBe(true);
    expect(clock.text).toContain("Cronômetro escondido");
  });

  it("durante a aula com o cronômetro: conta para trás a partir de 20:00", () => {
    expect(clockLabel({ running: true, showTimer: true, elapsedSec: 90, durationSec: null })).toEqual({
      text: "18:30",
      hidden: false,
    });
    expect(LESSON_LIMIT_SEC).toBe(1200);
  });

  it("depois da aula mostra a duração, escondida", () => {
    expect(clockLabel({ running: false, showTimer: true, elapsedSec: 0, durationSec: 754 })).toEqual({
      text: "Duração: 12:34",
      hidden: true,
    });
  });

  it("antes de começar: 20:00", () => {
    expect(clockLabel({ running: false, showTimer: false, elapsedSec: 0, durationSec: null })).toEqual({
      text: "20:00",
      hidden: false,
    });
  });
});
