import { expect, test } from "@playwright/test";
import { mockApi } from "../api-mock";

const STUDY = {
  topic: { subject: "Língua Portuguesa", kind: "t2018", index: 0, text: "Gêneros textuais" },
  essentials: ["Gênero é uma forma de texto usada num contexto."],
  keyConcepts: [{ term: "Suporte", meaning: "Onde o texto circula." }],
  everydayExample: "A receita de bolo.",
  commonMistakes: ["Confundir gênero com tipo textual."],
  likelyQuestions: [{ question: "O que é um gênero?", answer: "Uma forma de texto." }],
  references: [{ id: "marcuschi-2008", citation: "MARCUSCHI, L. A. Gêneros textuais. Parábola, 2008." }],
  generatedAt: "2026-12-23T10:00:00Z",
};

/** From the themes list, open a topic that has no guide yet, generate it, and read it. */
test("abrir um tema e gerar a explicação", async ({ page }) => {
  await mockApi(page);
  await page.route("**/api/topics/**/study", (route) =>
    route.request().method() === "POST"
      ? route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(STUDY) })
      : route.fallback(),
  );
  await page.goto("/temas");
  await page.getByRole("link", { name: "Estudar: Tema 1 (2018)" }).click();
  await expect(page).toHaveURL(/\/temas\/.+\/t2018\/0\?view=estudo$/);
  await page.getByRole("button", { name: "Gerar explicação" }).click();
  await expect(page.getByRole("heading", { name: "O essencial" })).toBeVisible();
  await expect(page.getByText("Confundir gênero com tipo textual.")).toBeVisible();
});
