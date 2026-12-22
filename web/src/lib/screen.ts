import { createLazyRoute, type AnyRouter, type RouteComponent } from "@tanstack/react-router";

/**
 * The lazy half of a route. `router.tsx` imports it, so its type cannot depend on the registered router:
 * `createLazyRoute(id)` alone closes that circle. Each route file exports its component as `Screen`.
 */
export const screen = (id: string, component: RouteComponent) =>
  createLazyRoute<AnyRouter>(id)({ component });
