import { expect, test } from "@playwright/test";
import { mockApi } from "../api-mock";

/** One real path: draw a theme on the Simulado, fill the plan, and have the panel review it. */
test("sortear um tema e revisar o plano com a banca", async ({ page }) => {
  await mockApi(page, { reviewText: "O plano está coerente com o tema." });
  await page.goto("/simulado");

  await page.getByRole("button", { name: "Sortear tema de 2018" }).click();
  await expect(page.locator(".board-facts")).toContainText(/Tema \d+ \(2018\)/);
  // After the draw the plan is the next step, so it is the one open.

  await page.getByLabel("Objetivos").fill("Identificar o gênero textual");
  await page.getByLabel("Avaliação").fill("Perguntas orais");

  await page.getByRole("button", { name: "Revisar o plano com a banca" }).click();
  await expect(page.getByText("O plano está coerente com o tema.")).toBeVisible();
});
