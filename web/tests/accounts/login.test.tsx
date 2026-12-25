import { screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ACCOUNT, ADMIN_ACCOUNT } from "../helpers/data";
import { fail, fakeApi } from "../helpers/api";
import { expectOneBoard, renderScreen } from "../helpers/screen";

const ACCEPTED = { email: "maria@example.com", password: "senha-certa-123" };

async function fillAndSubmit(user: Awaited<ReturnType<typeof renderScreen>>["user"]) {
  await user.type(screen.getByLabelText("E-mail"), ACCEPTED.email);
  await user.type(screen.getByLabelText("Senha"), ACCEPTED.password);
  await user.click(screen.getByRole("button", { name: "Entrar" }));
}

describe("tela de entrar", () => {
  it("entrar com a senha certa leva à página de volta", async () => {
    const api = fakeApi({
      "GET /api/auth/me": fail(401, "Sessão encerrada."),
      "POST /api/auth/login": ACCOUNT,
    });
    const { user, router } = await renderScreen("/entrar?voltar=%2Ftemas", { api });
    expectOneBoard();
    await fillAndSubmit(user);
    await waitFor(() => expect(router.state.location.pathname).toBe("/temas"));
    expect(api.calls("POST /api/auth/login")[0]?.body).toEqual(ACCEPTED);
  });

  it("sem página de volta, vai para Como funciona", async () => {
    const { user, router } = await renderScreen("/entrar", {
      api: fakeApi({ "POST /api/auth/login": ACCOUNT }),
    });
    await fillAndSubmit(user);
    await waitFor(() => expect(router.state.location.pathname).toBe("/"));
  });

  it("uma página de volta de outro site é ignorada: vai para a página inicial", async () => {
    const { user, router } = await renderScreen("/entrar?voltar=https%3A%2F%2Fevil.example%2Fx", {
      api: fakeApi({ "POST /api/auth/login": ACCOUNT }),
    });
    await fillAndSubmit(user);
    await waitFor(() => expect(router.state.location.pathname).toBe("/"));
  });

  it("uma senha inicial (troca obrigatória) manda para trocar a senha antes de qualquer tela", async () => {
    const { user, router } = await renderScreen("/entrar?voltar=%2Ftemas", {
      api: fakeApi({ "POST /api/auth/login": { ...ACCOUNT, mustChangePassword: true } }),
    });
    await fillAndSubmit(user);
    await waitFor(() => expect(router.state.location.pathname).toBe("/trocar-senha"));
  });

  it("senha errada: diz que e-mail ou senha não conferem, e fica na tela", async () => {
    const { user, router } = await renderScreen("/entrar", {
      api: fakeApi({ "POST /api/auth/login": fail(401, "Credenciais inválidas.") }),
    });
    await fillAndSubmit(user);
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "E-mail ou senha incorretos. Confira e tente de novo.",
    );
    expect(router.state.location.pathname).toBe("/entrar");
  });

  it("muitas tentativas (429): diz quanto esperar, com o Retry-After", async () => {
    const api = fakeApi({
      "POST /api/auth/login": () =>
        new Response(JSON.stringify({ detail: "Muitas tentativas." }), {
          status: 429,
          headers: { "Content-Type": "application/json", "Retry-After": "120" },
        }),
    });
    const { user } = await renderScreen("/entrar", { api });
    await fillAndSubmit(user);
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Muitas tentativas. Espere 2 minutos e tente de novo.",
    );
  });

  it("conta desativada: diz para falar com o administrador", async () => {
    const { user } = await renderScreen("/entrar", {
      api: fakeApi({ "POST /api/auth/login": fail(403, "Conta inativa.") }),
    });
    await fillAndSubmit(user);
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Esta conta está desativada. Fale com o administrador.",
    );
  });

  it("mostrar e ocultar a senha troca o tipo do campo", async () => {
    const { user } = await renderScreen("/entrar");
    const field = screen.getByLabelText("Senha");
    expect(field).toHaveAttribute("type", "password");
    await user.click(screen.getByRole("button", { name: "Mostrar senha" }));
    expect(field).toHaveAttribute("type", "text");
    await user.click(screen.getByRole("button", { name: "Ocultar senha" }));
    expect(field).toHaveAttribute("type", "password");
  });

  it("o botão Entrar fica desligado sem e-mail e senha", async () => {
    const { user } = await renderScreen("/entrar");
    expect(screen.getByRole("button", { name: "Entrar" })).toBeDisabled();
    await user.type(screen.getByLabelText("E-mail"), ACCOUNT.email);
    expect(screen.getByRole("button", { name: "Entrar" })).toBeDisabled();
  });

  it("uma conta de administrador também entra e vai para a página de volta", async () => {
    const { user, router } = await renderScreen("/entrar?voltar=%2Fhistorico", {
      api: fakeApi({ "POST /api/auth/login": ADMIN_ACCOUNT }),
    });
    await fillAndSubmit(user);
    await waitFor(() => expect(router.state.location.pathname).toBe("/historico"));
  });
});
