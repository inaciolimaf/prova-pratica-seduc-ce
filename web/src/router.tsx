/**
 * Each screen is a chunk of its own: this file holds only the paths. The component comes from `routes/<name>.tsx`,
 * which exports it as `Screen`. The screen URLs are the four tabs of the legacy app (glossary).
 */
import type { QueryClient } from "@tanstack/react-query";
import { createRoute, createRouter, type RouterHistory } from "@tanstack/react-router";
import { Loading } from "./components/States";
import { RouteError } from "./modules/shell";
import { rootRoute } from "./routes/root";

const parent = { getParentRoute: () => rootRoute };
const page = <P extends string>(path: P) => createRoute({ ...parent, path });

/** One concrete URL per screen; the topic screen has a sample (subject, kind, index) for the browser tests. */
export const ROUTE_PATHS = [
  "/comecar",
  "/",
  "/temas",
  "/temas/Língua%20Portuguesa/t2018/0",
  "/simulado",
  "/treinos",
  "/historico",
  "/entrar",
  "/trocar-senha",
  "/conta",
  "/admin/usuarios",
] as const;

/** The screens of the accounts: outside the tabs, and the only ones a person sees without a session (`/entrar`). */
export const ACCOUNT_PATHS = ["/entrar", "/trocar-senha", "/conta", "/admin/usuarios"] as const;

/** The topic screen's tab: "estudo" (the study guide) or "aula" (the model lesson). */
export type TopicView = "estudo" | "aula";

const topicRoute = createRoute({
  ...parent,
  path: "/temas/$subject/$kind/$index",
  validateSearch: (search: Record<string, unknown>): { view: TopicView } => ({
    view: search.view === "aula" ? "aula" : "estudo",
  }),
});

const loginRoute = createRoute({
  ...parent,
  path: "/entrar",
  validateSearch: (search: Record<string, unknown>): { voltar?: string } =>
    typeof search.voltar === "string" ? { voltar: search.voltar } : {},
});

export const ROUTES = [
  page("/comecar").lazy(() => import("./routes/start").then((m) => m.Screen)),
  page("/").lazy(() => import("./routes/guide").then((m) => m.Screen)),
  page("/temas").lazy(() => import("./routes/themes").then((m) => m.Screen)),
  topicRoute.lazy(() => import("./routes/topic").then((m) => m.Screen)),
  page("/simulado").lazy(() => import("./routes/rehearsal").then((m) => m.Screen)),
  page("/treinos").lazy(() => import("./routes/drills").then((m) => m.Screen)),
  page("/historico").lazy(() => import("./routes/history").then((m) => m.Screen)),
  loginRoute.lazy(() => import("./routes/login").then((m) => m.Screen)),
  page("/trocar-senha").lazy(() => import("./routes/change-password").then((m) => m.Screen)),
  page("/conta").lazy(() => import("./routes/account").then((m) => m.Screen)),
  page("/admin/usuarios").lazy(() => import("./routes/admin-users").then((m) => m.Screen)),
];

export const routeTree = rootRoute.addChildren(ROUTES);

/** The screen tests build the app through here too (with an in-memory `history`), so they run the real defaults. */
export function createAppRouter(queryClient: QueryClient, history?: RouterHistory) {
  return createRouter({
    routeTree,
    history,
    context: { queryClient },
    defaultPreload: "intent",
    // The guard's check and a lazy screen show the loading screen at once, not after a second.
    defaultPendingMs: 0,
    notFoundMode: "root",
    defaultErrorComponent: RouteError,
    defaultPendingComponent: () => <Loading />,
  });
}

declare module "@tanstack/react-router" {
  interface Register {
    router: ReturnType<typeof createAppRouter>;
  }
}
