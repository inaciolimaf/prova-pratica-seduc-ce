import type { Page } from "@playwright/test";

/** The API of the e2e run is mocked per test: no backend, no model, no network. */
const SUBJECTS = [
  {
    name: "Língua Portuguesa",
    themes2018: ["Gêneros textuais", "Coesão e coerência"],
    syllabus2026: ["Leitura crítica", "Produção de texto"],
  },
  { name: "Língua Inglesa", themes2018: [], syllabus2026: ["Reading comprehension"] },
];

const STATS = [{ subject: "Língua Portuguesa", candidates: 3966, eliminatedPct: 5.2, median: 21.3 }];

/** Answers the API paths the screens use; `plan-review` streams its text as a plain body. */
export async function mockApi(page: Page, reviewText = "O plano está coerente com o tema."): Promise<void> {
  await page.route("**/api/**", async (route) => {
    const url = new URL(route.request().url());
    const json = (body: unknown) =>
      route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(body) });
    if (url.pathname === "/api/subjects") return json(SUBJECTS);
    if (url.pathname === "/api/stats-2018") return json(STATS);
    if (url.pathname === "/api/panel/plan-review")
      return route.fulfill({ status: 200, contentType: "text/plain; charset=utf-8", body: reviewText });
    return route.fulfill({
      status: 404,
      contentType: "application/json",
      body: JSON.stringify({ detail: "sem rota de teste" }),
    });
  });
}
