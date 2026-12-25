import { screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { fail, fakeApi } from "../helpers/api";
import { ACCOUNT } from "../helpers/data";
import { expectOneBoard, renderScreen } from "../helpers/screen";

const FORCED = { ...ACCOUNT, mustChangePassword: true };

async function fillChange(
  user: Awaited<ReturnType<typeof renderScreen>>["user"],
  next: string,
  again: string,
) {
  await user.type(screen.getByLabelText("Senha atual"), "senha-inicial");
  await user.type(screen.getByLabelText("Nova senha"), next);
  await user.type(screen.getByLabelText("Repita a nova senha"), again);
  await user.click(screen.getByRole("button", { name: "Salvar nova senha" }));
}

describe("troca obrigatória da senha", () => {
  it("a senha nova tem pelo menos 8 caracteres", async () => {
    const { user } = await renderScreen("/trocar-senha", {
      api: fakeApi({ "GET /api/auth/me": FORCED }),
    });
    expectOneBoard();
    await fillChange(user, "curta", "curta");
    // The hint and the error say the same rule: the error is the paragraph that the field links to.
    expect(await screen.findByText("Use pelo menos 8 caracteres.", { selector: "p" })).toBeInTheDocument();
  });

  it("as duas vezes da senha nova precisam ser iguais", async () => {
    const { user } = await renderScreen("/trocar-senha", {
      api: fakeApi({ "GET /api/auth/me": FORCED }),
    });
    await fillChange(user, "nova-senha-1", "nova-senha-2");
    expect(await screen.findByText(/As senhas não são iguais/)).toBeInTheDocument();
  });

  it("trocar com sucesso manda à página inicial e manda a senha atual e a nova", async () => {
    const api = fakeApi({
      "GET /api/auth/me": FORCED,
      "POST /api/auth/password": null,
    });
    const { user, router } = await renderScreen("/trocar-senha", { api });
    await fillChange(user, "nova-senha-123", "nova-senha-123");
    await waitFor(() => expect(router.state.location.pathname).toBe("/"));
    expect(api.calls("POST /api/auth/password")[0]?.body).toEqual({
      currentPassword: "senha-inicial",
      newPassword: "nova-senha-123",
    });
  });

  it("senha atual errada: a mensagem da API aparece e a pessoa continua na tela", async () => {
    const api = fakeApi({
      "GET /api/auth/me": FORCED,
      "POST /api/auth/password": fail(401, "A senha atual não confere."),
    });
    const { user, router } = await renderScreen("/trocar-senha", { api });
    await fillChange(user, "nova-senha-123", "nova-senha-123");
    expect(await screen.findByRole("alert")).toHaveTextContent("A senha atual não confere.");
    expect(router.state.location.pathname).toBe("/trocar-senha");
  });
});

describe("minha conta", () => {
  it("mostra nome, e-mail e tipo de conta", async () => {
    await renderScreen("/conta");
    expectOneBoard();
    // The facts are written on the board (`Written`), not a definition list: the row of facts is the container.
    const details = document.querySelector(".board-facts") as HTMLElement;
    expect(within(details).getByText("Maria Teste")).toBeInTheDocument();
    expect(within(details).getByText("maria@example.com")).toBeInTheDocument();
    expect(within(details).getByText("Usuário")).toBeInTheDocument();
    expect(screen.getByText(/fale com o administrador/)).toBeInTheDocument();
  });

  it("troca a senha e confirma que as outras sessões foram encerradas", async () => {
    const api = fakeApi({ "POST /api/auth/password": null });
    const { user } = await renderScreen("/conta", { api });
    await fillChange(user, "outra-senha-456", "outra-senha-456");
    const status = await screen.findByText(/Senha trocada/);
    expect(status).toHaveTextContent("As outras sessões foram encerradas; esta continua aberta.");
    expect(within(status.closest("section") ?? document.body).getByText("Trocar senha")).toBeInTheDocument();
  });
});
