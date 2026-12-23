import type { QueryClient } from "@tanstack/react-query";
import { createRootRouteWithContext } from "@tanstack/react-router";
import { guardRoute } from "../modules/accounts";
import { NotFound, Shell } from "../modules/shell";

/** The root route: every screen passes the route guard (sign-in, forced password change) before it renders. */
export const rootRoute = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  component: Shell,
  notFoundComponent: NotFound,
  beforeLoad: ({ context, location }) => guardRoute(context.queryClient, location.pathname, location.href),
});
