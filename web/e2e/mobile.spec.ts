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

/** The header of a signed-in person fits 390 px too: the name, the menu and the tabs wrap, nothing scrolls. */
test("o cabeçalho com o menu da conta cabe em 390 px", async ({ page }) => {
  await mockApi(page, { account: ACCOUNTS.user });
  await page.goto("/temas");
  await page.getByRole("button", { name: ACCOUNTS.user.name }).click();
  await expect(page.getByRole("link", { name: "Minha conta" })).toBeVisible();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});
