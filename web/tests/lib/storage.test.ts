import { describe, expect, it } from "vitest";
import { createStorage } from "../../src/lib/storage";

/** A Map-backed Storage, so each test has its own and the browser's is never touched. */
function memory(): Storage {
  const data = new Map<string, string>();
  return {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => void data.set(key, value),
    removeItem: (key) => void data.delete(key),
    clear: () => data.clear(),
    key: () => null,
    get length() {
      return data.size;
    },
  } as Storage;
}

const isNumber = (raw: unknown) => (typeof raw === "number" ? raw : null);

describe("storage versionado", () => {
  it("lê o que escreveu com a mesma versão", () => {
    const backend = memory();
    const store = createStorage(() => backend);
    store.write("k", 1, 42);
    expect(store.read("k", 1, isNumber)).toBe(42);
  });

  it("ignora outra versão", () => {
    const backend = memory();
    const store = createStorage(() => backend);
    store.write("k", 1, 42);
    expect(store.read("k", 2, isNumber)).toBeNull();
  });

  it("ignora JSON corrompido sem lançar erro", () => {
    const backend = memory();
    backend.setItem("k", "{não é json");
    expect(createStorage(() => backend).read("k", 1, isNumber)).toBeNull();
  });

  it("ignora um dado que o validador recusa", () => {
    const backend = memory();
    const store = createStorage(() => backend);
    store.write("k", 1, "texto");
    expect(store.read("k", 1, isNumber)).toBeNull();
  });

  it("sem armazenamento disponível: nada quebra", () => {
    const store = createStorage(() => null);
    store.write("k", 1, 1);
    store.remove("k");
    expect(store.read("k", 1, isNumber)).toBeNull();
  });

  it("falha de cota ao gravar não lança erro", () => {
    const full = {
      ...memory(),
      setItem: () => {
        throw new Error("quota");
      },
    } as unknown as Storage;
    expect(() => createStorage(() => full).write("k", 1, 1)).not.toThrow();
  });

  it("remove a chave", () => {
    const backend = memory();
    const store = createStorage(() => backend);
    store.write("k", 1, 1);
    store.remove("k");
    expect(store.read("k", 1, isNumber)).toBeNull();
  });
});
