import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { ROUTE_PATHS } from "../src/router";
import { ACCOUNTS, mockApi } from "./api-mock";

/** The screens without the header tabs: the sign-in and the forced password change. */
const BARE = ["/entrar", "/trocar-senha"];

/** WCAG 2.2 AA: the rules of levels A and AA. */
const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"];

/**
 * Every route of the router opens in both themes, shows one main heading, names its page and has no serious or
 * critical accessibility violation (axe).
 */
for (const scheme of ["light", "dark"] as const) {
  test.describe(`tema ${scheme}`, () => {
    test.use({ colorScheme: scheme });

    for (const path of ROUTE_PATHS) {
      test(`rota ${path} abre e passa no axe (${scheme})`, async ({ page }) => {
        // The forced change only shows to someone who must change the password.
        await mockApi(page, { account: path === "/trocar-senha" ? ACCOUNTS.forced : ACCOUNTS.admin });
        await page.goto(path);
        await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
        if (!BARE.includes(path))
          await expect(page.getByRole("navigation", { name: "Seções" })).toBeVisible();
        await expect(page).toHaveTitle(/Ensaio da Prova Prática SEDUC-CE/);

        const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
        const failures = results.violations
          .filter((violation) => violation.impact === "serious" || violation.impact === "critical")
          .map((violation) => `${violation.id} (${violation.impact}): ${violation.help}`);
        expect(failures, failures.join("\n")).toEqual([]);
      });
    }
  });
}

test("as abas levam a cada rota", async ({ page }) => {
  await mockApi(page, { account: ACCOUNTS.user });
  await page.goto("/");
  for (const [label, path] of [
    ["Temas", "/temas"],
    ["Simulado", "/simulado"],
    ["Histórico", "/historico"],
    ["Como funciona", "/"],
  ] as const) {
    await page
      .getByRole("navigation", { name: "Seções" })
      .getByRole("link", { name: label, exact: true })
      .click();
    await expect(page).toHaveURL(new RegExp(`${path === "/" ? "/$" : path}$`));
  }
});
