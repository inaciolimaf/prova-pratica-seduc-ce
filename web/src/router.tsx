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

export const ROUTE_PATHS = ["/", "/temas", "/simulado", "/historico"] as const;

export const ROUTES = [
  page("/").lazy(() => import("./routes/guide").then((m) => m.Screen)),
  page("/temas").lazy(() => import("./routes/themes").then((m) => m.Screen)),
  page("/simulado").lazy(() => import("./routes/rehearsal").then((m) => m.Screen)),
  page("/historico").lazy(() => import("./routes/history").then((m) => m.Screen)),
];

export const routeTree = rootRoute.addChildren(ROUTES);

/** The screen tests build the app through here too (with an in-memory `history`), so they run the real defaults. */
export function createAppRouter(queryClient: QueryClient, history?: RouterHistory) {
  return createRouter({
    routeTree,
    history,
    context: { queryClient },
    defaultPreload: "intent",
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
