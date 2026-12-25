import { expect, test } from "@playwright/test";
import { ROUTE_PATHS } from "../src/router";
import { ACCOUNTS, mockApi } from "./api-mock";

/** At 390 x 844 no screen scrolls sideways: the page is as wide as the phone. */
for (const path of ROUTE_PATHS) {
  test(`rota ${path} sem rolagem horizontal em 390 px`, async ({ page }) => {
    await mockApi(page, { account: path === "/trocar-senha" ? ACCOUNTS.forced : ACCOUNTS.admin });
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });
}

/**
 * On the phone the navigation is one 52 px bar (spec 04 §10, item 8): the menu opens the same groups and the account
 * in a drawer, and nothing scrolls sideways.
 */
test("a barra do celular tem até 56 px e o menu abre as seções e a conta", async ({ page }) => {
  await mockApi(page, { account: ACCOUNTS.user });
  await page.goto("/temas");
  const bar = await page.locator(".topbar").boundingBox();
  expect(bar?.height ?? 999).toBeLessThanOrEqual(56);
  await page.getByRole("button", { name: "Abrir menu" }).click();
  await expect(page.getByRole("navigation", { name: "Seções" })).toBeVisible();
  await page.getByRole("button", { name: ACCOUNTS.user.name }).click();
  await expect(page.getByRole("link", { name: "Minha conta" })).toBeVisible();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});

/**
 * The 2018 results table of the home screen scrolls inside its own wrapper (`Table`, overflow-x: auto), never the page:
 * at 390 px the wrapper's content fits, or the page would scroll sideways.
 */
test("a tabela de resultados de 2018 cabe no seu bloco em 390 px", async ({ page }) => {
  await mockApi(page, { account: ACCOUNTS.user });
  await page.goto("/");
  const table = page.locator('table[aria-label="Resultado de 2018 por disciplina"]');
  await expect(table).toBeVisible();
  const wrapper = await table.evaluateHandle((node) => node.parentElement as HTMLElement);
  const fits = await wrapper.evaluate((node) => node.scrollWidth <= node.clientWidth);
  expect(fits).toBe(true);
});
