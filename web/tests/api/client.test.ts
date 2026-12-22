import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError, errorMessage, requestJson, requestStream } from "../../src/api/client";
import { fail, fakeApi, streamed } from "../helpers/api";

afterEach(() => vi.unstubAllGlobals());

describe("mensagens de erro em português", () => {
  it("usa o detalhe que a API mandou", () => {
    expect(errorMessage(new ApiError(503, "Sem chave de acesso."))).toBe("Sem chave de acesso.");
  });

  it("sem detalhe, usa o texto do status", () => {
    expect(errorMessage(new ApiError(429, undefined))).toMatch(/Muitos pedidos/);
    expect(errorMessage(new ApiError(502, undefined))).toMatch(/formato inesperado/);
    expect(errorMessage(new ApiError(500, undefined))).toBe(
      "O servidor respondeu com erro 500. Tente de novo.",
    );
  });

  it("sem resposta do servidor, diz que não conseguiu falar com ele", () => {
    expect(errorMessage(new TypeError("Failed to fetch"))).toMatch(/Não foi possível falar com o servidor/);
  });
});

describe("pedido JSON", () => {
  it("devolve o corpo da resposta", async () => {
    vi.stubGlobal("fetch", fakeApi({ "GET /api/subjects": [] }).fetch);
    await expect(requestJson("/api/subjects")).resolves.toEqual([]);
  });

  it("uma resposta de erro vira ApiError com o detalhe", async () => {
    vi.stubGlobal(
      "fetch",
      fakeApi({ "POST /api/panel/evaluation-prompt": fail(503, "Modelo fora do ar.") }).fetch,
    );
    const error = await requestJson("/api/panel/evaluation-prompt", { body: {} }).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).detail).toBe("Modelo fora do ar.");
  });
});

describe("texto em stream", () => {
  it("mostra o texto crescendo a cada pedaço", async () => {
    const seen: string[] = [];
    vi.stubGlobal(
      "fetch",
      fakeApi({ "POST /api/panel/plan-review": streamed(["Olá ", "a ", "banca."]) }).fetch,
    );
    const full = await requestStream("/api/panel/plan-review", {}, (text) => seen.push(text));
    expect(full).toBe("Olá a banca.");
    expect(seen[seen.length - 1]).toBe("Olá a banca.");
    // Every partial text is a prefix of the whole: the tail that could start the error mark is held back.
    expect(seen.every((text) => full.startsWith(text))).toBe(true);
    expect(seen.length).toBeGreaterThan(1);
  });

  it("marcador [[ERRO]] no meio do stream vira erro com a mensagem", async () => {
    const seen: string[] = [];
    vi.stubGlobal(
      "fetch",
      fakeApi({ "POST /api/panel/plan-review": streamed(["Parte boa. ", "[[ERRO]]Modelo caiu no meio."]) })
        .fetch,
    );
    const error = await requestStream("/api/panel/plan-review", {}, (text) => seen.push(text)).catch(
      (e: unknown) => e,
    );
    expect(error).toBeInstanceOf(ApiError);
    expect(errorMessage(error)).toBe("Modelo caiu no meio.");
    expect(seen[seen.length - 1]).toBe("Parte boa. ");
  });

  it("resposta de erro antes do stream vira ApiError", async () => {
    vi.stubGlobal("fetch", fakeApi({ "POST /api/panel/plan-review": fail(429, "Espere um minuto.") }).fetch);
    await expect(requestStream("/api/panel/plan-review", {}, () => {})).rejects.toBeInstanceOf(ApiError);
  });
});
