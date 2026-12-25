import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { TH } from "../../src/components/ui/Table";

const SRC = join(__dirname, "../../src");

/**
 * No file may be listed here: the minute marks of the model lesson are the figures of their rows now (the topic page
 * was redesigned onto the board). Every message box uses `Callout` (identity.md, the tells table).
 */
const ALLOWED = new Set<string>();

function sources(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return sources(path);
    return /\.tsx?$/.test(entry.name) ? [path] : [];
  });
}

describe("caixas de aviso sem barra colorida de um lado só", () => {
  it("nenhum arquivo de src/ usa border-l-4, fora a linha do tempo da aula modelo", () => {
    const offenders = sources(SRC)
      .map((file) => file.slice(SRC.length + 1))
      .filter((file) => !ALLOWED.has(file))
      .filter((file) => /border-l-4/.test(readFileSync(join(SRC, file), "utf8")));
    expect(offenders).toEqual([]);
  });
});

describe("cabeçalho de tabela em frase, sem maiúsculas espaçadas", () => {
  it("TH não usa uppercase nem tracking: o rótulo da coluna é lido como frase", () => {
    expect(TH).not.toMatch(/uppercase|tracking-/);
  });
});

describe("células de números", () => {
  it("NUM é uma célula completa: tem o espaçamento e a linha das outras (a coluna 2026 do barema encostava na borda)", async () => {
    const { NUM, TD } = await import("../../src/components/ui");
    for (const piece of ["px-3", "py-2", "border-b", "border-line"]) {
      expect(NUM.split(" ")).toContain(piece);
      expect(TD.split(" ")).toContain(piece);
    }
  });
});
