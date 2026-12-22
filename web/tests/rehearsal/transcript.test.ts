import { describe, expect, it } from "vitest";
import { appendDictated, currentRun, lastStampSec, startRun } from "../../src/modules/rehearsal/transcript";

describe("transcrição", () => {
  it("a primeira frase na aula leva o instante; as seguintes, só a cada 25 segundos", () => {
    let text = appendDictated("", "bom dia", 0);
    expect(text).toBe("[00:00] bom dia");
    text = appendDictated(text, "turma", 10);
    expect(text).toBe("[00:00] bom dia turma");
    text = appendDictated(text, "hoje vamos", 25);
    expect(text).toBe("[00:00] bom dia turma\n[00:25] hoje vamos");
  });

  it("fora da aula a frase entra sem instante, separada por espaço", () => {
    expect(appendDictated("", "  olá  ", null)).toBe("olá");
    expect(appendDictated("olá", "mundo", null)).toBe("olá mundo");
    expect(appendDictated("olá ", "mundo", null)).toBe("olá mundo");
  });

  it("frase vazia não muda nada", () => {
    expect(appendDictated("abc", "   ", 40)).toBe("abc");
  });

  it("uma nova aula começa depois do separador e conta os instantes a partir dele", () => {
    const started = startRun(appendDictated("", "primeira", 100));
    expect(currentRun(started).trim()).toBe("");
    expect(lastStampSec(started)).toBeNull();
    expect(appendDictated(started, "segunda", 0)).toContain("[00:00] segunda");
  });

  it("startRun em transcrição vazia não põe separador", () => {
    expect(startRun("   ")).toBe("   ");
  });

  it("lê o último instante da aula atual", () => {
    expect(lastStampSec("[00:05] a\n[01:10] b")).toBe(70);
  });
});
