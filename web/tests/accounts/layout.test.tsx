import { screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ApiError } from "../../src/api/client";
import { fakeApi } from "../helpers/api";
import { ACCOUNT, ADMIN_ACCOUNT, ADMIN_USERS } from "../helpers/data";
import { expectOneBoard, renderScreen } from "../helpers/screen";

const adminApi = (extra: Parameters<typeof fakeApi>[0] = {}) =>
  fakeApi({ "GET /api/auth/me": ADMIN_ACCOUNT, "GET /api/admin/users": ADMIN_USERS, ...extra });

/** A `matchMedia` that answers the narrow query as matching (a phone width). */
function phoneWidth() {
  vi.stubGlobal("matchMedia", () => ({
    matches: true,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
}

describe("Usuários em tela estreita: cartões, não tabela", () => {
  it("abaixo de 1024 px cada pessoa é um cartão com as ações, sem tabela", async () => {
    phoneWidth();
    const { user } = await renderScreen("/admin/usuarios", { api: adminApi() });
    const list = await screen.findByRole("list", { name: "Usuários cadastrados" });
    expect(screen.queryByRole("table", { name: "Usuários cadastrados" })).toBeNull();
    const card = within(list).getByRole("article", { name: "Maria Teste" });
    expect(within(card).getByText("maria@example.com")).toBeInTheDocument();
    await user.click(within(card).getByRole("button", { name: "Redefinir senha" }));
    expect(within(card).getByLabelText(/Nova senha inicial para Maria Teste/)).toBeInTheDocument();
  });
});

describe("Usuários: estado vazio e carregamento", () => {
  it("lista vazia diz quem falta e qual é a ação", async () => {
    await renderScreen("/admin/usuarios", { api: adminApi({ "GET /api/admin/users": [] }) });
    expect(await screen.findByText("Ainda não há ninguém cadastrado.")).toBeInTheDocument();
    expect(screen.getByText(/Cadastre a primeira pessoa com o botão Novo usuário/)).toBeInTheDocument();
    expect(screen.queryByRole("table", { name: "Usuários cadastrados" })).toBeNull();
  });
});

describe("Usuários: um botão sólido por tela", () => {
  it("com o formulário aberto, 'Fechar cadastro' é secundário e 'Criar usuário' é o principal", async () => {
    const { user } = await renderScreen("/admin/usuarios", { api: adminApi() });
    await user.click(await screen.findByRole("button", { name: "Novo usuário" }));
    expect(screen.getByRole("button", { name: "Fechar cadastro" })).toHaveAttribute(
      "data-variant",
      "outline",
    );
    expect(screen.getByRole("button", { name: "Criar usuário" })).toHaveAttribute("data-variant", "primary");
  });
});

describe("E-mail na tabela quebra só entre as partes do endereço", () => {
  it("o e-mail tem pontos de quebra depois de @ e de cada ponto", async () => {
    await renderScreen("/admin/usuarios", { api: adminApi() });
    const row = await screen.findByRole("row", { name: /Maria Teste/ });
    expect(row.querySelectorAll("wbr")).toHaveLength(2); // after "@" and after "example."
  });
});

describe("Entrar durante a espera de 429", () => {
  it("o botão fica desligado e a contagem aparece até a espera acabar", async () => {
    const api = fakeApi({
      "POST /api/auth/login": () => {
        throw new ApiError(429, "Muitas tentativas.", "", 3);
      },
    });
    const { user } = await renderScreen("/entrar", { api });
    await user.type(screen.getByLabelText("E-mail"), ACCOUNT.email);
    await user.type(screen.getByLabelText("Senha"), "senha-errada-2026");
    await user.click(screen.getByRole("button", { name: "Entrar" }));
    expect(await screen.findByText("Tente de novo em 3 s.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Entrar" })).toBeDisabled();
  });

  it("sem e-mail e senha, a tela diz o que falta", async () => {
    await renderScreen("/entrar");
    expectOneBoard();
    expect(screen.getByText("Preencha o e-mail e a senha para entrar.")).toBeInTheDocument();
  });
});

describe("Senha: a ajuda some quando o erro aparece, e 'Mostrar senha' fica no campo", () => {
  it("a regra aparece uma vez só: no erro, não na ajuda", async () => {
    const { user } = await renderScreen("/conta", { api: fakeApi({ "GET /api/auth/me": ACCOUNT }) });
    await user.click(await screen.findByRole("button", { name: "Salvar nova senha" }));
    expect(await screen.findByText("Use pelo menos 8 caracteres.")).toBeInTheDocument();
    expect(screen.getAllByText("Use pelo menos 8 caracteres.")).toHaveLength(1);
  });

  it("o botão de mostrar fica dentro do campo", async () => {
    await renderScreen("/conta", { api: fakeApi({ "GET /api/auth/me": ACCOUNT }) });
    const field = screen.getByLabelText("Nova senha");
    const toggle = within(field.parentElement as HTMLElement).getByRole("button", { name: "Mostrar senha" });
    expect(toggle.parentElement).toContainElement(field);
    await waitFor(() => expect(field).toHaveAttribute("type", "password"));
  });
});
