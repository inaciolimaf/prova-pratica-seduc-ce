import type { Page, Route } from "@playwright/test";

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

const REFERENCES = [{ id: "marcuschi-2008", citation: "MARCUSCHI, L. A. Gêneros textuais. Parábola, 2008." }];

/** The people of the e2e run. The sign-in accepts `MOCK_PASSWORD` for the ordinary user. */
export const MOCK_PASSWORD = "senha-certa-123";
export const ACCOUNTS = {
  admin: {
    id: 1,
    name: "Inácio Admin",
    email: "admin@example.com",
    role: "admin",
    mustChangePassword: false,
  },
  user: {
    id: 2,
    name: "Maria Teste",
    email: "maria@example.com",
    role: "user",
    mustChangePassword: false,
  },
  forced: {
    id: 2,
    name: "Maria Teste",
    email: "maria@example.com",
    role: "user",
    mustChangePassword: true,
  },
} as const;

type Account = (typeof ACCOUNTS)[keyof typeof ACCOUNTS];

const USERS = [
  { ...ACCOUNTS.admin, active: true, lastLoginAt: "2026-12-23T10:00:00Z" },
  { ...ACCOUNTS.user, active: true, lastLoginAt: null },
  {
    id: 3,
    name: "Ana Desligada",
    email: "ana@example.com",
    role: "user",
    active: false,
    lastLoginAt: null,
    mustChangePassword: false,
  },
];

export interface MockOptions {
  /** The text the panel's plan review streams. */
  reviewText?: string;
  /** Who is signed in at the start; `null` means nobody (the sign-in screen). Default: the admin. */
  account?: Account | null;
}

/** Answers the API paths the screens use; `plan-review` streams its text as a plain body. */
export async function mockApi(page: Page, options: MockOptions = {}): Promise<void> {
  const reviewText = options.reviewText ?? "O plano está coerente com o tema.";
  let account: Account | null = options.account === undefined ? ACCOUNTS.admin : options.account;

  await page.route("**/api/**", async (route) => {
    const url = new URL(route.request().url());
    const method = route.request().method();
    const json = (body: unknown, status = 200) =>
      route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });
    const problem = (status: number, detail: string, headers: Record<string, string> = {}) =>
      route.fulfill({
        status,
        contentType: "application/problem+json",
        headers,
        body: JSON.stringify({ title: detail, status, detail }),
      });

    if (url.pathname === "/api/auth/me") return account ? json(account) : problem(401, "Sessão encerrada.");
    if (url.pathname === "/api/auth/login") {
      const body = route.request().postDataJSON() as { email: string; password: string };
      if (body.email === ACCOUNTS.user.email && body.password === MOCK_PASSWORD) {
        account = ACCOUNTS.user;
        return json(account);
      }
      return problem(401, "Credenciais inválidas.");
    }
    if (url.pathname === "/api/auth/logout") {
      account = null;
      return route.fulfill({ status: 204, body: "" });
    }
    if (url.pathname === "/api/admin/users") return json(USERS);
    if (/^\/api\/admin\/users\/[^/]+\/password$/.test(url.pathname))
      return route.fulfill({ status: 204, body: "" });
    if (/^\/api\/admin\/users\/[^/]+$/.test(url.pathname) && method === "PATCH") return json(USERS[1]);

    if (url.pathname === "/api/subjects") return json(SUBJECTS);
    if (url.pathname === "/api/stats-2018") return json(STATS);
    // A topic not generated yet: the screen offers to generate it (the kind `not-generated`).
    if (/^\/api\/topics\/[^/]+\/[^/]+\/\d+\/(study|model-lesson)$/.test(url.pathname) && method === "GET")
      return route.fulfill({
        status: 404,
        contentType: "application/problem+json",
        body: JSON.stringify({
          type: "not-generated",
          title: "Ainda não gerado",
          status: 404,
          detail: "Ainda não gerado.",
        }),
      });
    if (/^\/api\/subjects\/[^/]+\/references$/.test(url.pathname)) return json(REFERENCES);
    if (url.pathname === "/api/panel/plan-review") return streamText(route, reviewText);
    return json({ detail: "sem rota de teste" }, 404);
  });
}

function streamText(route: Route, text: string) {
  return route.fulfill({ status: 200, contentType: "text/plain; charset=utf-8", body: text });
}
