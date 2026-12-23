import { describe, expect, it } from "vitest";
import {
  freshState,
  loadState,
  openStoreFor,
  saveState,
  setStoreOwner,
  storeKeyFor,
  STORE_KEY,
} from "../../src/lib/store";

const legacy = { ...freshState(), themeLabel: "Tema 1 (2018)", theme: "Gêneros textuais", cut: "Só o conto" };

/** A copy as the app wrote it before accounts: the un-namespaced key. */
function writeLegacy(): void {
  localStorage.setItem(STORE_KEY, JSON.stringify({ version: 1, data: legacy }));
}

describe("uma cópia do ensaio por pessoa", () => {
  it("a chave leva o id da pessoa", () => {
    expect(storeKeyFor("user-1")).toBe("ensaio-seduc-ce:user-1");
  });

  it("duas pessoas no mesmo navegador não misturam rascunhos", () => {
    openStoreFor("ana");
    saveState({ ...freshState(), cut: "recorte da Ana" });
    openStoreFor("bruno");
    expect(loadState().cut).toBe("");
    saveState({ ...freshState(), cut: "recorte do Bruno" });
    openStoreFor("ana");
    expect(loadState().cut).toBe("recorte da Ana");
  });

  it("sem dona (fora da sessão) nada é lido nem gravado", () => {
    setStoreOwner(null);
    saveState({ ...freshState(), cut: "não deve gravar" });
    expect(loadState()).toEqual(freshState());
    expect(localStorage.length).toBe(0);
  });
});

describe("adoção da cópia antiga, uma vez", () => {
  it("o primeiro a entrar neste navegador recebe a cópia sem chave", () => {
    writeLegacy();
    openStoreFor("ana");
    expect(loadState()).toEqual(legacy);
  });

  it("a cópia antiga some depois da adoção: a segunda pessoa começa do zero", () => {
    writeLegacy();
    openStoreFor("ana");
    expect(localStorage.getItem(STORE_KEY)).toBeNull();
    openStoreFor("bruno");
    expect(loadState()).toEqual(freshState());
  });

  it("quem já tem cópia própria mantém a sua, e a antiga é consumida", () => {
    openStoreFor("ana");
    saveState({ ...freshState(), cut: "já é a Ana" });
    writeLegacy();
    openStoreFor("ana");
    expect(loadState().cut).toBe("já é a Ana");
    expect(localStorage.getItem(STORE_KEY)).toBeNull();
  });

  it("sem cópia antiga, abrir a cópia de uma pessoa não cria nada", () => {
    openStoreFor("ana");
    expect(localStorage.getItem(storeKeyFor("ana"))).toBeNull();
    expect(loadState()).toEqual(freshState());
  });
});
