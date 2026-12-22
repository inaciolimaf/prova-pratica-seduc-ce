import { describe, expect, it } from "vitest";
import { formatDateTime, formatNumber, formatPercent } from "../../src/lib/formatting";

describe("formatação pt-BR", () => {
  it("números com vírgula decimal e ponto de milhar", () => {
    expect(formatNumber(21.3, 1)).toBe("21,3");
    expect(formatNumber(3966)).toBe("3.966");
    expect(formatNumber(18.456)).toBe("18,46");
  });

  it("percentual a partir de uma razão", () => {
    expect(formatPercent(0.052)).toBe("5,2%");
  });

  it("data e hora no formato brasileiro", () => {
    expect(formatDateTime("2026-12-22T12:05:00")).toMatch(/22\/12\/2026/);
  });
});
