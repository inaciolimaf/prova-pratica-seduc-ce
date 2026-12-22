import { createRootRoute } from "@tanstack/react-router";
import { NotFound, Shell } from "../modules/shell";

export const rootRoute = createRootRoute({ component: Shell, notFoundComponent: NotFound });
