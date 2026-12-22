import { describe, expect, it } from "vitest";
import { freshState, loadState, MAX_HISTORY, parseState, saveState, STORE_KEY } from "../../src/lib/store";

describe("estado do ensaio", () => {
  it("sem nada guardado, começa do zero com a disciplina padrão", () => {
    expect(loadState()).toEqual(freshState());
    expect(freshState().subject).toBe("Língua Portuguesa");
  });

  it("guarda e lê de volta o mesmo estado", () => {
    const state = { ...freshState(), themeLabel: "Tema 1 (2018)", theme: "Gêneros", cut: "Só o conto" };
    saveState(state);
    expect(loadState()).toEqual(state);
  });

  it("uma cópia corrompida é descartada: estado novo", () => {
    localStorage.setItem(STORE_KEY, "{quebrado");
    expect(loadState()).toEqual(freshState());
  });

  it("uma cópia de outra versão é descartada", () => {
    localStorage.setItem(STORE_KEY, JSON.stringify({ version: 0, data: freshState() }));
    expect(loadState()).toEqual(freshState());
  });

  it("um campo com tipo errado invalida a cópia inteira", () => {
    expect(parseState({ ...freshState(), cut: 10 })).toBeNull();
    expect(parseState({ ...freshState(), questions: [{ who: "x" }] })).toBeNull();
    expect(parseState(null)).toBeNull();
    expect(parseState([])).toBeNull();
  });

  it("não aceita campo de série: o plano só tem os cinco campos", () => {
    const parsed = parseState({ ...freshState(), plan: { ...freshState().plan, serie: "1º ano" } });
    expect(parsed?.plan).not.toHaveProperty("serie");
    expect(Object.keys(freshState())).not.toContain("serie");
  });

  it("o histórico é limitado a 50 ensaios ao ler", () => {
    const entry = {
      when: "2026-12-22T10:00:00.000Z",
      subject: "L",
      theme: "t",
      score: 20,
      pedagogical: 6,
      specific: 14,
      focus: "",
    };
    const parsed = parseState({
      ...freshState(),
      history: Array.from({ length: MAX_HISTORY + 5 }, () => entry),
    });
    expect(parsed?.history).toHaveLength(MAX_HISTORY);
  });
});
