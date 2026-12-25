import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { buttonClass } from "../../src/components/ui/Button";

/**
 * The contrast of the token pairs the screens put together, in both themes. The values are read from
 * `src/styles.css`, where each token is `light-dark(light, dark)`: a pair that loses its contrast fails here,
 * before a screen is looked at. Text needs 4.5:1 (WCAG 1.4.3); a control boundary and the focus ring need 3:1
 * (WCAG 1.4.11, 2.4.13 for the focus appearance).
 */
type Theme = "light" | "dark";

// The web tests run from `web/` (`npm test`): the stylesheet is read from there.
const css = readFileSync(resolve(process.cwd(), "src/styles.css"), "utf8");
const rootBlock = /:root\s*\{([\s\S]*?)\n\}/.exec(css)?.[1] ?? "";

/** Every `--token: light-dark(a, b)` of the root block, split into one value per theme. */
function tokens(): Map<string, Record<Theme, string>> {
  const map = new Map<string, Record<Theme, string>>();
  for (const match of rootBlock.matchAll(
    /--([a-z-]+):\s*light-dark\((#[0-9a-fA-F]{6}),\s*(#[0-9a-fA-F]{6})\)/g,
  )) {
    map.set(match[1] ?? "", { light: match[2] ?? "", dark: match[3] ?? "" });
  }
  return map;
}

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((index) => {
    const channel = Number.parseInt(hex.slice(index, index + 2), 16) / 255;
    return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * (r ?? 0) + 0.7152 * (g ?? 0) + 0.0722 * (b ?? 0);
}

function contrast(a: string, b: string): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (light + 0.05) / (dark + 0.05);
}

const TEXT_PAIRS: [string, string][] = [
  ["ink", "bg"],
  ["ink", "board"],
  ["muted", "bg"],
  ["muted", "board"],
  ["marker", "board"],
  ["marker", "bg"],
  ["on-marker", "marker"],
  ["on-red", "red"],
  ["red", "board"],
  ["red", "red-soft"],
  ["ink", "red-soft"],
  ["amber", "amber-soft"],
  ["ink", "amber-soft"],
  ["amber", "board"],
  ["green", "board"],
  ["green", "green-soft"],
  ["ink", "green-soft"],
  ["ink", "marker-soft"],
  ["muted", "marker-soft"],
  ["on-go", "go"],
  ["go", "board"],
  ["ink", "go-soft"],
  ["time", "board"],
  ["time", "time-soft"],
  ["ink", "paper"],
  ["muted", "paper"],
  ["marker", "paper"],
  ["red", "paper"],
  ["red", "bg"],
  ["ink", "time-soft"],
];

const CONTROL_PAIRS: [string, string][] = [
  ["focus", "bg"],
  ["focus", "board"],
  ["marker", "board"],
  ["edge", "board"],
  ["edge", "bg"],
];

describe("contraste dos pares de tokens", () => {
  const map = tokens();

  it("lê todos os tokens usados nos pares, nos dois temas", () => {
    for (const [a, b] of [...TEXT_PAIRS, ...CONTROL_PAIRS]) {
      expect(map.get(a), `--${a}`).toBeDefined();
      expect(map.get(b), `--${b}`).toBeDefined();
    }
  });

  for (const theme of ["light", "dark"] as const) {
    it(`texto tem ao menos 4,5:1 no tema ${theme}`, () => {
      for (const [text, background] of TEXT_PAIRS) {
        const ratio = contrast(map.get(text)![theme], map.get(background)![theme]);
        expect(ratio, `--${text} sobre --${background} (${theme})`).toBeGreaterThanOrEqual(4.5);
      }
    });

    it(`bordas de controles e anel de foco têm ao menos 3:1 no tema ${theme}`, () => {
      for (const [control, background] of CONTROL_PAIRS) {
        const ratio = contrast(map.get(control)![theme], map.get(background)![theme]);
        expect(ratio, `--${control} sobre --${background} (${theme})`).toBeGreaterThanOrEqual(3);
      }
    });
  }
});

describe("o texto do botão primário fica visível (o link não vence a cor do botão)", () => {
  it("a cor do link está numa camada do CSS, abaixo das classes de utilidade", () => {
    expect(css).toMatch(/@layer base\s*\{\s*a\s*\{\s*color:\s*var\(--ink\)/);
  });

  it("cada variante do botão carrega o par texto e fundo que o teste mede", () => {
    const primary = buttonClass("primary");
    expect(primary).toContain("text-on-go");
    expect(primary).toContain("bg-go");
    const danger = buttonClass("danger");
    expect(danger).toContain("text-red");
    expect(danger).toContain("bg-board");
    expect(TEXT_PAIRS).toContainEqual(["on-go", "go"]);
    expect(TEXT_PAIRS).toContainEqual(["red", "board"]);
  });
});
