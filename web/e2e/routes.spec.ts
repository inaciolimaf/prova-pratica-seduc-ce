import { expect, test } from "@playwright/test";
import { ROUTE_PATHS } from "../src/router";
import { mockApi } from "./api-mock";

/** Every route of the router opens, shows one main heading and names its page. */
for (const path of ROUTE_PATHS) {
  test(`rota ${path} abre`, async ({ page }) => {
    await mockApi(page);
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Seções" })).toBeVisible();
    await expect(page).toHaveTitle(/Ensaio da Prova Prática SEDUC-CE/);
  });
}

test("as abas levam a cada rota", async ({ page }) => {
  await mockApi(page);
  await page.goto("/");
  for (const [label, path] of [
    ["Temas", "/temas"],
    ["Simulado", "/simulado"],
    ["Histórico", "/historico"],
    ["Como funciona", "/"],
  ] as const) {
    await page.getByRole("link", { name: label }).click();
    await expect(page).toHaveURL(new RegExp(`${path === "/" ? "/$" : path}$`));
  }
});
