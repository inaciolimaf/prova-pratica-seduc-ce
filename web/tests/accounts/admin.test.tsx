import { screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { fakeApi, type Call } from "../helpers/api";
import { ACCOUNT, ADMIN_ACCOUNT, ADMIN_USERS } from "../helpers/data";
import { expectOneBoard, renderScreen } from "../helpers/screen";

const adminApi = (extra: Parameters<typeof fakeApi>[0] = {}) =>
  fakeApi({
    "GET /api/auth/me": ADMIN_ACCOUNT,
    "GET /api/admin/users": ADMIN_USERS,
    ...extra,
  });

const row = (name: RegExp) => screen.getByRole("row", { name });

describe("Usuários: só para o administrador", () => {
  it("quem não é administrador vê 'sem permissão' e nenhuma lista", async () => {
    const api = fakeApi({ "GET /api/auth/me": ACCOUNT });
    await renderScreen("/admin/usuarios", { api });
    expect(await screen.findByText(/sem permissão/i)).toBeInTheDocument();
    expect(screen.queryByRole("table", { name: "Usuários cadastrados" })).toBeNull();
    expect(api.calls("GET /api/admin/users")).toHaveLength(0);
  });

  it("no menu da conta, quem não é administrador não vê 'Usuários'", async () => {
    const { user } = await renderScreen("/temas", { api: fakeApi({ "GET /api/auth/me": ACCOUNT }) });
    await user.click(screen.getByRole("button", { name: "Maria Teste" }));
    expect(screen.getByRole("link", { name: "Minha conta" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Usuários" })).toBeNull();
    expect(screen.getByRole("button", { name: "Sair" })).toBeInTheDocument();
  });

  it("no menu da conta, o administrador vê 'Usuários'", async () => {
    const { user } = await renderScreen("/temas", { api: adminApi() });
    await user.click(await screen.findByRole("button", { name: "Inácio Admin" }));
    expect(screen.getByRole("link", { name: "Usuários" })).toHaveAttribute("href", "/admin/usuarios");
  });
});

describe("Usuários: lista e cadastro", () => {
  it("mostra nome, e-mail, tipo, situação e último acesso de cada pessoa", async () => {
    await renderScreen("/admin/usuarios", { api: adminApi() });
    expect(await screen.findByRole("table", { name: "Usuários cadastrados" })).toBeInTheDocument();
    expectOneBoard();
    expect(row(/Maria Teste/)).toHaveTextContent("maria@example.com");
    expect(row(/Maria Teste/)).toHaveTextContent("Nunca entrou");
    expect(row(/Ana Desligada/)).toHaveTextContent("Desativada");
  });

  it("criar usuário: o nome, o e-mail, a senha e o tipo vão para a API", async () => {
    const api = adminApi({
      "POST /api/admin/users": () => ({ ...ADMIN_USERS[1]!, id: 9, name: "Irmã" }),
    });
    const { user } = await renderScreen("/admin/usuarios", { api });
    await user.click(await screen.findByRole("button", { name: "Novo usuário" }));
    await user.type(screen.getByLabelText("Nome"), "  Irmã  ");
    await user.type(screen.getByLabelText("E-mail"), "irma@example.com");
    await user.type(screen.getByLabelText("Senha inicial"), "troca-ja-2026");
    await user.selectOptions(screen.getByLabelText("Tipo de conta"), "admin");
    await user.click(screen.getByRole("button", { name: "Criar usuário" }));
    await waitFor(() => expect(api.calls("POST /api/admin/users")).toHaveLength(1));
    expect(api.calls("POST /api/admin/users")[0]?.body).toEqual({
      name: "Irmã",
      email: "irma@example.com",
      password: "troca-ja-2026",
      role: "admin",
    });
    expect(await screen.findByText(/Conta de Irmã criada/)).toBeInTheDocument();
  });

  it("'Gerar senha' preenche uma senha legível que passa na regra e pode ser copiada", async () => {
    const { user } = await renderScreen("/admin/usuarios", { api: adminApi() });
    await user.click(await screen.findByRole("button", { name: "Novo usuário" }));
    await user.click(screen.getByRole("button", { name: "Gerar senha" }));
    const field = screen.getByLabelText("Senha inicial") as HTMLInputElement;
    expect(field.value).toMatch(/^[a-hj-km-np-z2-9]{4}(-[a-hj-km-np-z2-9]{4}){2}$/);
    expect(screen.getByRole("button", { name: "Copiar" })).toBeInTheDocument();
  });

  it("uma senha inicial curta não é enviada: o campo diz a regra", async () => {
    const api = adminApi();
    const { user } = await renderScreen("/admin/usuarios", { api });
    await user.click(await screen.findByRole("button", { name: "Novo usuário" }));
    await user.type(screen.getByLabelText("Nome"), "Irmã");
    await user.type(screen.getByLabelText("E-mail"), "irma@example.com");
    await user.type(screen.getByLabelText("Senha inicial"), "curta");
    await user.click(screen.getByRole("button", { name: "Criar usuário" }));
    expect(await screen.findByText("Use pelo menos 8 caracteres.")).toBeInTheDocument();
    expect(api.calls("POST /api/admin/users")).toHaveLength(0);
  });

  it("um e-mail sem forma de e-mail é recusado antes de ir à API", async () => {
    const api = adminApi();
    const { user } = await renderScreen("/admin/usuarios", { api });
    await user.click(await screen.findByRole("button", { name: "Novo usuário" }));
    await user.type(screen.getByLabelText("Nome"), "Irmã");
    await user.type(screen.getByLabelText("E-mail"), "irma-sem-arroba");
    await user.type(screen.getByLabelText("Senha inicial"), "senha-boa-2026");
    await user.click(screen.getByRole("button", { name: "Criar usuário" }));
    expect(await screen.findByText(/Informe um e-mail válido/)).toBeInTheDocument();
    expect(api.calls("POST /api/admin/users")).toHaveLength(0);
  });
});

describe("Usuários: ações de cada linha", () => {
  it("redefinir senha: a nova senha inicial vai para o usuário escolhido", async () => {
    const api = adminApi({ "POST /api/admin/users/*/password": null });
    const { user } = await renderScreen("/admin/usuarios", { api });
    await user.click(within(row(/Maria Teste/)).getByRole("button", { name: "Redefinir senha" }));
    await user.type(screen.getByLabelText(/Nova senha inicial para Maria Teste/), "reset-senha-2026");
    await user.click(screen.getByRole("button", { name: "Salvar nova senha" }));
    await waitFor(() => expect(api.calls("POST /api/admin/users/*/password")).toHaveLength(1));
    const [call] = api.calls("POST /api/admin/users/*/password") as Call[];
    expect(call?.path).toBe("/api/admin/users/2/password");
    expect(call?.body).toEqual({ password: "reset-senha-2026" });
  });

  it("desativar e reativar mandam a situação nova", async () => {
    const api = adminApi({
      "PATCH /api/admin/users/*": (call) => ({ ...ADMIN_USERS[1]!, ...(call.body as object) }),
    });
    const { user } = await renderScreen("/admin/usuarios", { api });
    await user.click(within(row(/Maria Teste/)).getByRole("button", { name: "Desativar" }));
    await waitFor(() => expect(api.calls("PATCH /api/admin/users/*")).toHaveLength(1));
    expect(api.calls("PATCH /api/admin/users/*")[0]?.body).toEqual({ active: false });
    await user.click(within(row(/Ana Desligada/)).getByRole("button", { name: "Reativar" }));
    await waitFor(() => expect(api.calls("PATCH /api/admin/users/*")).toHaveLength(2));
    expect(api.calls("PATCH /api/admin/users/*")[1]?.path).toBe("/api/admin/users/3");
    expect(api.calls("PATCH /api/admin/users/*")[1]?.body).toEqual({ active: true });
  });

  it("mudar o tipo de conta manda o tipo novo", async () => {
    const api = adminApi({ "PATCH /api/admin/users/*": ADMIN_USERS[1]! });
    const { user } = await renderScreen("/admin/usuarios", { api });
    await user.click(within(row(/Maria Teste/)).getByRole("button", { name: "Tornar administrador" }));
    await waitFor(() => expect(api.calls("PATCH /api/admin/users/*")).toHaveLength(1));
    expect(api.calls("PATCH /api/admin/users/*")[0]?.body).toEqual({ role: "admin" });
  });

  it("a própria linha: não pode desativar nem rebaixar, e diz por quê", async () => {
    await renderScreen("/admin/usuarios", { api: adminApi() });
    const mine = row(/Inácio Admin/);
    expect(within(mine).getByRole("button", { name: "Desativar" })).toBeDisabled();
    expect(within(mine).getByRole("button", { name: "Tornar usuário" })).toBeDisabled();
    expect(within(mine).getByText(/Você não pode desativar nem rebaixar/)).toBeInTheDocument();
    expect(within(mine).getByRole("button", { name: "Redefinir senha" })).toBeEnabled();
  });
});
