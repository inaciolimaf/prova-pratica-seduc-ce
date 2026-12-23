import { describe, expect, it } from "vitest";
import { generatePassword, MIN_PASSWORD, passwordError } from "../../src/lib/password";

describe("regra da senha", () => {
  it("pelo menos 8 caracteres", () => {
    expect(passwordError("1234567")).toMatch(/pelo menos 8/);
    expect(passwordError("12345678")).toBeNull();
    expect(MIN_PASSWORD).toBe(8);
  });
});

describe("senha gerada", () => {
  it("tem três grupos de quatro letras e números legíveis, e passa na regra", () => {
    let turn = 0;
    const password = generatePassword((size) => (turn++ * 7) % size);
    expect(password).toMatch(/^[a-hj-km-np-z2-9]{4}-[a-hj-km-np-z2-9]{4}-[a-hj-km-np-z2-9]{4}$/);
    expect(passwordError(password)).toBeNull();
  });

  it("não tem 0, o, 1, l nem i, que se confundem ao ler ou ditar", () => {
    for (let i = 0; i < 50; i++) expect(generatePassword()).not.toMatch(/[01oil]/);
  });

  it("cada chamada sorteia de novo (com o gerador do navegador)", () => {
    expect(generatePassword()).not.toBe(generatePassword());
  });
});
