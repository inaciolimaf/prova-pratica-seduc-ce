import { join } from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { ACCOUNTS, MOCK_PASSWORD, mockApi } from "../api-mock";

/**
 * Screenshots for the frontend audit (`make audit-shots`). Not part of `make e2e`: the Playwright project "audit"
 * runs this file alone. Every surface is drawn at 390, 768 and 1280 px, in light and dark, into web/audit-shots/
 * (git-ignored). The API is mocked, so the captures are the same on every run.
 */

type Account = (typeof ACCOUNTS)[keyof typeof ACCOUNTS];

const WIDTHS = [390, 768, 1280] as const;
const THEMES = ["light", "dark"] as const;
const TOPIC = "/temas/L%C3%ADngua%20Portuguesa/t2018/0";
// Over MIN_WORDS_TO_EVALUATE (120 words): below it the result button stays disabled.
const TRANSCRIPT =
  "Bom dia, pessoal. Hoje vamos conversar sobre gêneros textuais, a partir de uma notícia do jornal da cidade. " +
  "Primeiro, observem o título e a foto. Depois, vamos identificar quem escreveu, para quem e com que objetivo. ".repeat(
    8,
  );

const LONG_USERS = [
  {
    id: 1,
    name: "Inácio Admin",
    email: "admin@example.com",
    role: "admin",
    active: true,
    lastLoginAt: "2026-12-23T10:00:00Z",
    mustChangePassword: false,
  },
  {
    id: 2,
    name: "Maria Aparecida dos Santos Oliveira Rodrigues",
    email: "maria.aparecida.dos.santos@escola.ce.gov.br",
    role: "user",
    active: true,
    lastLoginAt: "2026-12-22T18:45:00Z",
    mustChangePassword: false,
  },
  {
    id: 3,
    name: "José Ribamar de Sousa Filho",
    email: "jose.ribamar.de.sousa.filho@seduc.ce.gov.br",
    role: "user",
    active: false,
    lastLoginAt: null,
    mustChangePassword: true,
  },
];

const GUIDE = {
  topic: {
    subject: "Língua Portuguesa",
    kind: "t2018",
    index: 0,
    text: "Gêneros textuais",
  },
  essentials: [
    "Gênero textual é uma forma de texto usada em situações reais, como a notícia, a carta e a receita.",
    "O gênero se define pela função, pelo público e pelo suporte, mais do que pela forma.",
    "Na aula, mostre exemplos reais antes de falar da teoria.",
  ],
  keyConcepts: [
    { term: "Função social", meaning: "Para que o texto serve na vida real." },
    { term: "Suporte", meaning: "Onde o texto circula: jornal, cartaz, celular." },
    { term: "Estrutura", meaning: "Como as partes do texto se organizam." },
    { term: "Linguagem", meaning: "Registro formal ou informal, e o vocabulário escolhido." },
  ],
  everydayExample:
    "Uma lista de compras tem função, público e suporte próprios, e ninguém a confunde com um poema.",
  commonMistakes: [
    "Ensinar o gênero como uma lista de regras sem exemplo.",
    "Confundir gênero com tipo textual (narrar, descrever, argumentar).",
    "Ficar preso ao texto escrito e esquecer o oral.",
  ],
  likelyQuestions: [
    {
      question: "O que é um gênero textual?",
      answer: "É uma forma de texto ligada a uma situação de uso, com função, público e suporte próprios.",
    },
    {
      question: "Como você ensinaria a diferença entre notícia e reportagem?",
      answer: "Pela intenção e pelo tempo de apuração: a notícia relata o fato, a reportagem o aprofunda.",
    },
    {
      question: "Por que começar pelo exemplo?",
      answer: "Porque o aluno reconhece o gênero antes de nomear, e a teoria ganha sentido.",
    },
  ],
  references: [{ id: "marcuschi-2008", citation: "MARCUSCHI, L. A. Gêneros textuais. Parábola, 2008." }],
};

const LESSON = {
  topic: GUIDE.topic,
  cut: "Reconhecer a notícia como gênero textual, pela função e pelo suporte.",
  plan: {
    objectives: "Identificar os elementos de uma notícia.",
    content: "Gêneros textuais: notícia, função social e suporte.",
    methodology: "Leitura de um exemplo real e roda de perguntas.",
    assessment: "Perguntas orais sobre o texto lido.",
    references: "MARCUSCHI, L. A. Gêneros textuais. Parábola, 2008.",
  },
  script: [
    {
      fromMin: 0,
      toMin: 2,
      phase: "abertura",
      say: "Bom dia. Hoje vamos ler uma notícia.",
      board: "Título: Gêneros",
    },
    {
      fromMin: 2,
      toMin: 6,
      phase: "introdução",
      say: "O que é uma notícia? Quem escreve?",
      board: "Notícia",
    },
    {
      fromMin: 6,
      toMin: 14,
      phase: "desenvolvimento",
      say: "Vamos observar função, público e suporte.",
      board: "Função",
    },
    {
      fromMin: 14,
      toMin: 18,
      phase: "atividade",
      say: "Em dupla, classifiquem outro texto.",
      board: "Atividade",
    },
    { fromMin: 18, toMin: 20, phase: "síntese", say: "Resuma o que vimos.", board: "Síntese" },
  ],
  board: { left: "Função", center: "Notícia", right: "Suporte" },
  whyItWorks: [
    "O aluno parte de um texto que já conhece.",
    "A lousa organiza a ideia em três partes que a banca consegue acompanhar.",
  ],
};

const EVALUATION = {
  offTopic: false,
  eliminationAlert: "",
  eliminated: false,
  pedagogical: [
    { aspect: "Domínio do conteúdo", grade: 2.5, comment: "O conceito está correto e bem situado." },
    { aspect: "Metodologia", grade: 2, comment: "Faltou explicar o porquê da atividade." },
  ],
  specific1: [{ aspect: "Planejamento", grade: 3, comment: "Plano coerente com o tema." }],
  specific2: [{ aspect: "Recursos e lousa", grade: 1.5, comment: "A lousa ficou solta no fim." }],
  pedagogicalTotal: 4.5,
  specificTotal: 4.5,
  score: 9,
  structure: {
    introduction: "Boa abertura, com exemplo do dia a dia.",
    development: "O desenvolvimento acompanha o plano, mas corre no final.",
    conclusion: "A síntese foi rápida demais.",
  },
  time: "Cerca de 18 minutos, dentro do tempo.",
  board: "A lousa tem três áreas e acompanha a aula.",
  questioning: "As perguntas da banca foram respondidas em parte.",
  strengths: ["Exemplo real logo no início.", "Linguagem clara para o público."],
  improvements: [
    { problem: "Síntese apressada.", fix: "Reserve dois minutos para recapitular em três frases." },
    { problem: "Pouca interação com o aluno fictício.", fix: "Faça uma pergunta a cada bloco." },
  ],
  nextRehearsal: "Treine a síntese com o cronômetro.",
  summary: "Aula segura, com estrutura clara. Falta fechar melhor e usar a lousa até o fim.",
};

const QUESTIONS = [
  { who: "Presidente da banca", question: "Como você definiria um gênero textual para a turma?" },
  { who: "Avaliador 1", question: "Que exemplo você levaria para a sala e por quê?" },
  { who: "Avaliador 2", question: "Como saberia que os alunos entenderam o conceito?" },
];

/** Notes of this browser's copy of the rehearsal, with two past evaluations (the owner is the admin, id 1). */
const HISTORY_SEED = {
  version: 1,
  data: {
    subject: "Língua Portuguesa",
    themeLabel: "Tema 2 (2018)",
    theme: "Coesão e coerência",
    cut: "",
    plan: { objectives: "", content: "", methodology: "", assessment: "", references: "" },
    transcript: "",
    questions: [],
    showTimer: false,
    beep15: false,
    durationSec: null,
    lastEvaluation: null,
    startingDone: [],
    drillResults: {},
    history: [
      {
        when: "2026-12-20T14:10:00Z",
        subject: "Língua Portuguesa",
        theme: "Gêneros textuais, com a notícia como exemplo de quem escreve para quem",
        score: 9.5,
        pedagogical: 4.5,
        specific: 5,
        focus: "Síntese apressada",
      },
      {
        when: "2026-12-22T09:30:00Z",
        subject: "Língua Portuguesa",
        theme: "Coesão e coerência",
        score: 7,
        pedagogical: 3.5,
        specific: 3.5,
        focus: "Pouco tempo para as perguntas",
      },
    ],
  },
};

interface Answer {
  status: number;
  body: unknown;
  contentType?: string;
  headers?: Record<string, string>;
}

/** Answers the API calls that match, after the default mocks (the later route wins); the rest fall through. */
function answer(page: Page, match: (path: string, method: string) => boolean, reply: Answer | "hang") {
  return page.route("**/api/**", (route) => {
    const url = new URL(route.request().url());
    if (!match(url.pathname, route.request().method())) return route.fallback();
    if (reply === "hang") return undefined;
    return route.fulfill({
      status: reply.status,
      contentType: reply.contentType ?? "application/json",
      headers: reply.headers,
      body: typeof reply.body === "string" ? reply.body : JSON.stringify(reply.body),
    });
  });
}

const problem = (status: number, detail: string, headers?: Record<string, string>): Answer => ({
  status,
  contentType: "application/problem+json",
  headers,
  body: { type: "about:blank", title: detail, status, detail },
});

/** The error box of a failed request: the app retries once (about 1 s) before it shows the error, so wait for it. */
async function errorShown(page: Page, detail: string) {
  await expect(
    page.getByRole("button", { name: "Tentar de novo" }).or(page.getByText(detail)).first(),
  ).toBeVisible({
    timeout: 15_000,
  });
}

async function go(page: Page, path: string) {
  await page.goto(path);
  await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
  await page.waitForTimeout(250);
}

/** Opens a step of the Simulado (one is open at a time); an open step's button says "Fechar", so it is left alone. */
async function openStep(page: Page, title: string) {
  const opener = page.getByRole("button", { name: new RegExp(`^(Abrir|Ver): ${title}$`) });
  if (await opener.count()) await opener.click();
}

/** The account menu: at the foot of the rail on the desktop, inside the menu drawer on the phone. */
async function openAccountMenu(page: Page, name: string) {
  const menu = page.getByRole("button", { name: "Abrir menu" });
  if (await menu.isVisible()) await menu.click();
  await page.getByRole("button", { name }).last().click();
}

/** The rehearsal with a drawn theme and a partly written plan. */
async function planned(page: Page) {
  await go(page, "/simulado");
  // Each capture starts from an empty rehearsal: the copy kept by the last capture would change the flow.
  await page.evaluate(() => window.localStorage.clear());
  await go(page, "/simulado");
  await page.getByRole("button", { name: "Sortear tema de 2018" }).click();
  await expect(page.locator(".board-facts")).toContainText(/Tema \d+ \(2018\)/);
  await openStep(page, "Plano de aula");
  await page.getByLabel("Objetivos").fill("Identificar o gênero textual e os elementos da notícia");
  await page.getByLabel("Avaliação").fill("Perguntas orais");
}

/** The rehearsal after the lesson: the clock started, a transcript, and the lesson ended. */
async function lessonEnded(page: Page) {
  await planned(page);
  await openStep(page, "A aula");
  await page.getByRole("button", { name: "Entrar na sala e começar" }).click();
  await page.getByLabel("Transcrição da aula").fill(TRANSCRIPT);
  await page.getByRole("button", { name: "Encerrar aula" }).click();
}

interface Surface {
  name: string;
  account: Account | null;
  /** Answers that override the default mocks for this surface only. */
  mocks?: (page: Page) => Promise<void>;
  /** Localstorage of this browser before the page loads (the rehearsal's copy). */
  seed?: boolean;
  /** Sets the page up: navigates and performs the steps that lead to the state. */
  act: (page: Page) => Promise<void>;
}

const SURFACES: Surface[] = [
  // Routes, each in its usual state.
  { name: "entrar", account: null, act: (page) => go(page, "/entrar") },
  {
    name: "trocar-senha",
    account: ACCOUNTS.forced,
    act: (page) => go(page, "/trocar-senha"),
  },
  { name: "conta", account: ACCOUNTS.user, act: (page) => go(page, "/conta") },
  { name: "admin-usuarios", account: ACCOUNTS.admin, act: (page) => go(page, "/admin/usuarios") },
  { name: "comecar", account: ACCOUNTS.user, act: (page) => go(page, "/comecar") },
  { name: "como-funciona", account: ACCOUNTS.user, act: (page) => go(page, "/") },
  { name: "temas", account: ACCOUNTS.user, act: (page) => go(page, "/temas") },
  { name: "tema-estudo", account: ACCOUNTS.user, act: (page) => go(page, `${TOPIC}?view=estudo`) },
  { name: "tema-aula", account: ACCOUNTS.user, act: (page) => go(page, `${TOPIC}?view=aula`) },
  { name: "simulado-inicio", account: ACCOUNTS.user, act: (page) => go(page, "/simulado") },
  { name: "simulado-plano", account: ACCOUNTS.user, act: planned },
  {
    name: "simulado-assistente",
    account: ACCOUNTS.user,
    act: async (page) => {
      await planned(page);
      await page.getByRole("button", { name: "Montar com ajuda" }).click();
    },
  },
  {
    name: "simulado-aula",
    account: ACCOUNTS.user,
    act: async (page) => {
      await planned(page);
      await openStep(page, "A aula");
      await page.getByRole("button", { name: "Entrar na sala e começar" }).click();
    },
  },
  {
    name: "simulado-perguntas",
    account: ACCOUNTS.user,
    act: async (page) => {
      await lessonEnded(page);
      await openStep(page, "Arguição da banca");
      await page.getByRole("button", { name: "Receber as perguntas" }).click();
      await expect(page.getByText("Como você definiria")).toBeVisible();
    },
  },
  {
    name: "simulado-resultado",
    account: ACCOUNTS.user,
    act: async (page) => {
      await lessonEnded(page);
      await openStep(page, "Resultado");
      await page.getByRole("button", { name: "Avaliar minha aula" }).click();
      await expect(page.getByText("Aula segura, com estrutura clara")).toBeVisible();
    },
  },
  { name: "treinos", account: ACCOUNTS.user, act: (page) => go(page, "/treinos") },
  { name: "historico-vazio", account: ACCOUNTS.user, act: (page) => go(page, "/historico") },
  {
    name: "historico-com-ensaios",
    account: ACCOUNTS.user,
    seed: true,
    act: (page) => go(page, "/historico"),
  },
  { name: "nao-encontrada", account: ACCOUNTS.user, act: (page) => go(page, "/nao-existe") },

  // Loading, empty and error states.
  {
    name: "temas-carregando",
    account: ACCOUNTS.user,
    mocks: (page) => answer(page, (path) => path === "/api/subjects", "hang"),
    act: (page) => go(page, "/temas"),
  },
  {
    name: "temas-vazio",
    account: ACCOUNTS.user,
    mocks: (page) => answer(page, (path) => path === "/api/subjects", { status: 200, body: [] }),
    act: (page) => go(page, "/temas"),
  },
  {
    name: "temas-erro-500",
    account: ACCOUNTS.user,
    mocks: (page) =>
      answer(
        page,
        (path) => path === "/api/subjects",
        problem(500, "Não foi possível carregar as disciplinas agora."),
      ),
    act: async (page) => {
      await go(page, "/temas");
      await errorShown(page, "Não foi possível carregar as disciplinas agora.");
    },
  },
  {
    name: "como-funciona-erro-502",
    account: ACCOUNTS.user,
    mocks: (page) =>
      answer(
        page,
        (path) => path === "/api/stats-2018",
        problem(502, "O serviço de estatísticas não respondeu."),
      ),
    act: async (page) => {
      await go(page, "/");
      await errorShown(page, "O serviço de estatísticas não respondeu.");
    },
  },
  {
    name: "tema-erro-gerar",
    account: ACCOUNTS.user,
    mocks: (page) =>
      answer(
        page,
        (path, method) => /\/study$/.test(path) && method === "POST",
        problem(502, "A IA não respondeu a tempo. Tente de novo em alguns instantes."),
      ),
    act: async (page) => {
      await go(page, `${TOPIC}?view=estudo`);
      await page.getByRole("button", { name: "Gerar explicação" }).click();
      await errorShown(page, "A IA não respondeu a tempo. Tente de novo em alguns instantes.");
    },
  },
  {
    name: "tema-estudo-gerado",
    account: ACCOUNTS.user,
    mocks: (page) => answer(page, (path) => /\/topics\/.+\/study$/.test(path), { status: 200, body: GUIDE }),
    act: (page) => go(page, `${TOPIC}?view=estudo`),
  },
  {
    name: "tema-aula-gerada",
    account: ACCOUNTS.user,
    mocks: (page) =>
      answer(page, (path) => /\/topics\/.+\/model-lesson$/.test(path), { status: 200, body: LESSON }),
    act: (page) => go(page, `${TOPIC}?view=aula`),
  },
  {
    name: "simulado-resultado-erro",
    account: ACCOUNTS.user,
    mocks: (page) =>
      answer(
        page,
        (path) => path === "/api/panel/evaluation",
        problem(500, "A banca não conseguiu avaliar a aula. Tente de novo."),
      ),
    act: async (page) => {
      await lessonEnded(page);
      await openStep(page, "Resultado");
      await page.getByRole("button", { name: "Avaliar minha aula" }).click();
      // The result step shows the API's detail in its live status line (not an alert box).
      await expect(page.getByText("A banca não conseguiu avaliar a aula. Tente de novo.")).toBeVisible();
    },
  },

  // Sign-in and password forms: validation and rate limit.
  {
    name: "entrar-senha-errada",
    account: null,
    act: async (page) => {
      await go(page, "/entrar");
      await page.getByLabel("E-mail").fill("maria@example.com");
      await page.getByLabel("Senha", { exact: true }).fill("senha-errada");
      await page.getByRole("button", { name: "Entrar" }).click();
      await expect(page.getByRole("alert")).toBeVisible();
    },
  },
  {
    name: "entrar-sem-senha",
    account: null,
    act: async (page) => {
      await go(page, "/entrar");
      await page.getByLabel("E-mail").fill("maria@example.com");
    },
  },
  {
    name: "entrar-limite-429",
    account: null,
    mocks: (page) =>
      answer(
        page,
        (path) => path === "/api/auth/login",
        problem(429, "Muitas tentativas. Aguarde 30 segundos e tente de novo.", { "Retry-After": "30" }),
      ),
    act: async (page) => {
      await go(page, "/entrar");
      await page.getByLabel("E-mail").fill("maria@example.com");
      await page.getByLabel("Senha", { exact: true }).fill(MOCK_PASSWORD);
      await page.getByRole("button", { name: "Entrar" }).click();
      await expect(page.getByRole("alert")).toBeVisible();
    },
  },
  {
    name: "trocar-senha-regras",
    account: ACCOUNTS.forced,
    act: async (page) => {
      await go(page, "/trocar-senha");
      await page.getByLabel("Senha atual").fill(MOCK_PASSWORD);
      await page.getByLabel("Nova senha", { exact: true }).fill("123");
      await page.getByLabel("Repita a nova senha").fill("456");
      await page.getByRole("button", { name: /salvar|trocar|alterar|confirmar/i }).click();
      await page.waitForTimeout(300);
    },
  },

  // Admin: the users table and the new-user form.
  {
    name: "admin-usuarios-nomes-longos",
    account: ACCOUNTS.admin,
    mocks: (page) =>
      answer(page, (path, method) => path === "/api/admin/users" && method === "GET", {
        status: 200,
        body: LONG_USERS,
      }),
    act: (page) => go(page, "/admin/usuarios"),
  },
  {
    name: "admin-usuarios-vazio",
    account: ACCOUNTS.admin,
    mocks: (page) =>
      answer(page, (path, method) => path === "/api/admin/users" && method === "GET", {
        status: 200,
        body: [],
      }),
    act: (page) => go(page, "/admin/usuarios"),
  },
  {
    name: "admin-usuarios-erro-500",
    account: ACCOUNTS.admin,
    mocks: (page) =>
      answer(
        page,
        (path, method) => path === "/api/admin/users" && method === "GET",
        problem(500, "Não foi possível carregar os usuários."),
      ),
    act: async (page) => {
      await go(page, "/admin/usuarios");
      await errorShown(page, "Não foi possível carregar os usuários.");
    },
  },
  {
    name: "admin-usuarios-carregando",
    account: ACCOUNTS.admin,
    mocks: (page) => answer(page, (path, method) => path === "/api/admin/users" && method === "GET", "hang"),
    act: (page) => go(page, "/admin/usuarios"),
  },
  {
    name: "admin-novo-usuario-senha-gerada",
    account: ACCOUNTS.admin,
    mocks: (page) =>
      answer(page, (path, method) => path === "/api/admin/users" && method === "GET", {
        status: 200,
        body: LONG_USERS,
      }),
    act: async (page) => {
      await go(page, "/admin/usuarios");
      await page.getByRole("button", { name: "Novo usuário" }).click();
      await page.getByRole("button", { name: "Gerar senha" }).click();
    },
  },
  {
    name: "admin-novo-usuario-erros",
    account: ACCOUNTS.admin,
    mocks: (page) =>
      answer(page, (path, method) => path === "/api/admin/users" && method === "GET", {
        status: 200,
        body: LONG_USERS,
      }),
    act: async (page) => {
      await go(page, "/admin/usuarios");
      await page.getByRole("button", { name: "Novo usuário" }).click();
      await page.getByRole("button", { name: "Criar usuário" }).click();
    },
  },
  {
    name: "admin-usuarios-sem-permissao",
    account: ACCOUNTS.user,
    act: (page) => go(page, "/admin/usuarios"),
  },
  {
    name: "menu-da-conta-aberto",
    account: ACCOUNTS.admin,
    act: async (page) => {
      await go(page, "/temas");
      await openAccountMenu(page, ACCOUNTS.admin.name);
      await expect(page.getByRole("link", { name: "Minha conta" })).toBeVisible();
    },
  },
];

const SHOTS_DIR = () => join(test.info().project.testDir, "..", "audit-shots");

for (const surface of SURFACES) {
  test(`captura ${surface.name}`, async ({ page }) => {
    test.setTimeout(900_000);
    await mockApi(page, { account: surface.account });
    await answer(page, (path) => path === "/api/panel/questions", { status: 200, body: QUESTIONS });
    await answer(page, (path) => path === "/api/panel/evaluation", { status: 200, body: EVALUATION });
    await answer(page, (path) => path === "/api/panel/evaluation-prompt", {
      status: 200,
      body: { prompt: "Você é a banca da prova prática. Avalie a aula abaixo com o barema da CEV/UECE." },
    });
    await surface.mocks?.(page);
    if (surface.seed) {
      await page.addInitScript((seed) => {
        window.localStorage.setItem("ensaio-seduc-ce", JSON.stringify(seed));
      }, HISTORY_SEED);
    }
    for (const theme of THEMES) {
      await page.emulateMedia({ colorScheme: theme });
      for (const width of WIDTHS) {
        await page.setViewportSize({ width, height: 900 });
        await surface.act(page);
        await page.screenshot({
          path: join(SHOTS_DIR(), `${surface.name}--${width}-${theme}.png`),
          fullPage: true,
          animations: "disabled",
        });
      }
    }
  });
}
