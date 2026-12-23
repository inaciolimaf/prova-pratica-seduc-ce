import { expect, test } from "@playwright/test";
import { ACCOUNTS, MOCK_PASSWORD, mockApi } from "../api-mock";

/** Nobody is signed in: the first screen sends the person to `/entrar`, and the sign-in returns them there. */
test("sem sessão, entra e volta à página pedida", async ({ page }) => {
  await mockApi(page, { account: null });
  await page.goto("/temas");
  await expect(page).toHaveURL(/\/entrar\?voltar=/);
  await expect(page.getByRole("heading", { level: 1, name: "Entrar" })).toBeVisible();

  await page.getByLabel("E-mail").fill(ACCOUNTS.user.email);
  await page.getByLabel("Senha").fill(MOCK_PASSWORD);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page).toHaveURL(/\/temas$/);
  await expect(page.getByRole("button", { name: ACCOUNTS.user.name })).toBeVisible();
});

test("senha errada mostra a mensagem e fica na tela de entrar", async ({ page }) => {
  await mockApi(page, { account: null });
  await page.goto("/entrar");
  await page.getByLabel("E-mail").fill(ACCOUNTS.user.email);
  await page.getByLabel("Senha").fill("outra-senha");
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page.getByRole("alert")).toHaveText("E-mail ou senha incorretos. Confira e tente de novo.");
  await expect(page).toHaveURL(/\/entrar$/);
});

test("sair pelo menu leva à tela de entrar", async ({ page }) => {
  await mockApi(page);
  await page.goto("/");
  await page.getByRole("button", { name: ACCOUNTS.admin.name }).click();
  await page.getByRole("button", { name: "Sair" }).click();
  await expect(page).toHaveURL(/\/entrar$/);
});

test("troca obrigatória: qualquer tela leva a trocar a senha", async ({ page }) => {
  await mockApi(page, { account: ACCOUNTS.forced });
  await page.goto("/simulado");
  await expect(page).toHaveURL(/\/trocar-senha$/);
  await expect(page.getByRole("heading", { level: 1, name: "Troque sua senha" })).toBeVisible();
});
