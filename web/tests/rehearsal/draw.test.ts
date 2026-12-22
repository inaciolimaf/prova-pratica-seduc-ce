import { describe, expect, it } from "vitest";
import { draw } from "../../src/modules/rehearsal/draw";

describe("sorteio", () => {
  it("sorteia um item pela escolha do gerador", () => {
    expect(draw(["a", "b", "c"], () => 0)).toEqual({ index: 0, value: "a" });
    expect(draw(["a", "b", "c"], () => 0.99)).toEqual({ index: 2, value: "c" });
  });

  it("lista vazia não sorteia nada", () => {
    expect(draw([])).toBeNull();
  });

  it("um gerador que devolve 1 nunca passa do fim", () => {
    expect(draw(["a", "b"], () => 1)?.index).toBe(1);
  });
});
