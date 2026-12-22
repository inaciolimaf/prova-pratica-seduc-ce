import { describe, expect, it } from "vitest";
import { scoreTone } from "../../src/lib/scoring";

describe("tom da nota", () => {
  it("acima da mediana de 2018 é bom; entre 12,5 e a mediana, neutro; abaixo de 12,5, baixo", () => {
    expect(scoreTone(21.3)).toBe("good");
    expect(scoreTone(12.5)).toBe("mid");
    expect(scoreTone(12.49)).toBe("low");
  });
});
