import { waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { fail, fakeApi } from "../helpers/api";
import { ACCOUNT } from "../helpers/data";
import { renderScreen } from "../helpers/screen";

describe("guarda de rota", () => {
  it("sem sessão, qualquer tela manda para entrar, com a página de volta", async () => {
    const { router } = await renderScreen("/temas?view=aula", {
      api: fakeApi({ "GET /api/auth/me": fail(401, "Sessão encerrada.") }),
    });
    await waitFor(() => expect(router.state.location.pathname).toBe("/entrar"));
    expect(router.state.location.search).toEqual({ voltar: "/temas?view=aula" });
  });

  it("a verificação de sessão roda antes de qualquer tela, inclusive o histórico", async () => {
    const api = fakeApi({ "GET /api/auth/me": ACCOUNT });
    const { router } = await renderScreen("/historico", { api });
    expect(router.state.location.pathname).toBe("/historico");
    expect(api.calls("GET /api/auth/me").length).toBeGreaterThan(0);
  });

  it("com troca obrigatória, toda tela vai para trocar a senha", async () => {
    const { router } = await renderScreen("/temas", {
      api: fakeApi({ "GET /api/auth/me": { ...ACCOUNT, mustChangePassword: true } }),
    });
    await waitFor(() => expect(router.state.location.pathname).toBe("/trocar-senha"));
  });

  it("sem troca obrigatória, /trocar-senha volta para a página inicial", async () => {
    const { router } = await renderScreen("/trocar-senha", { api: fakeApi() });
    await waitFor(() => expect(router.state.location.pathname).toBe("/"));
  });

  it("a tela de entrar não pede sessão", async () => {
    const api = fakeApi({ "GET /api/auth/me": fail(401, "Sessão encerrada.") });
    const { router } = await renderScreen("/entrar", { api });
    expect(router.state.location.pathname).toBe("/entrar");
    expect(api.calls("GET /api/auth/me")).toHaveLength(0);
  });

  it("uma falha que não é 401 não manda para entrar: mostra o erro", async () => {
    const { router } = await renderScreen("/temas", {
      api: fakeApi({ "GET /api/auth/me": fail(500, "Falha no servidor.") }),
    });
    expect(router.state.location.pathname).toBe("/temas");
  });
});
