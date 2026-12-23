import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError, requestJson, requestStream, setUnauthorizedHandler } from "../../src/api/client";

afterEach(() => {
  vi.unstubAllGlobals();
  window.history.replaceState({}, "", "/");
});

function answer(status: number, headers: Record<string, string> = {}) {
  const fetchMock = vi.fn<typeof fetch>(
    async () => new Response(JSON.stringify({ detail: "não" }), { status, headers }),
  );
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

describe("cada chamada leva a sessão e o cabeçalho de CSRF", () => {
  it("pedido JSON: cookie da sessão e X-Requested-With", async () => {
    const fetchMock = vi.fn<typeof fetch>(async () => new Response("[]", { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    await requestJson("/api/subjects");
    const init = fetchMock.mock.calls[0]?.[1] as RequestInit;
    expect(init.credentials).toBe("include");
    expect(init.headers).toMatchObject({ "X-Requested-With": "ensaio" });
  });

  it("texto em stream também leva os dois", async () => {
    const fetchMock = vi.fn<typeof fetch>(async () => new Response("ok", { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    await requestStream("/api/panel/plan-review", {}, () => {});
    const init = fetchMock.mock.calls[0]?.[1] as RequestInit;
    expect(init.credentials).toBe("include");
    expect(init.headers).toMatchObject({ "X-Requested-With": "ensaio" });
  });
});

describe("401 leva para entrar, com a página de volta", () => {
  it("uma chamada do app que responde 401 manda para /entrar?voltar=<caminho atual>", async () => {
    window.history.replaceState({}, "", "/temas?view=aula");
    const handler = vi.fn();
    setUnauthorizedHandler(handler);
    answer(401);
    await requestJson("/api/panel/questions", { body: {} }).catch(() => {});
    expect(handler).toHaveBeenCalledWith("/entrar?voltar=%2Ftemas%3Fview%3Daula");
  });

  it("o 401 da verificação de sessão não redireciona: a guarda decide", async () => {
    const handler = vi.fn();
    setUnauthorizedHandler(handler);
    answer(401);
    await requestJson("/api/auth/me").catch(() => {});
    expect(handler).not.toHaveBeenCalled();
  });

  it("na própria tela de entrar, o 401 do login não redireciona", async () => {
    window.history.replaceState({}, "", "/entrar");
    const handler = vi.fn();
    setUnauthorizedHandler(handler);
    answer(401);
    const error = await requestJson("/api/auth/login", { body: {} }).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(handler).not.toHaveBeenCalled();
  });
});

describe("limite de tentativas", () => {
  it("o Retry-After do 429 vem no erro, em segundos", async () => {
    answer(429, { "Retry-After": "120" });
    const error = await requestJson("/api/auth/login", { body: {} }).catch((e: unknown) => e);
    expect((error as ApiError).status).toBe(429);
    expect((error as ApiError).retryAfter).toBe(120);
  });

  it("sem Retry-After, o erro não tem espera", async () => {
    answer(429);
    const error = await requestJson("/api/auth/login", { body: {} }).catch((e: unknown) => e);
    expect((error as ApiError).retryAfter).toBeUndefined();
  });
});
