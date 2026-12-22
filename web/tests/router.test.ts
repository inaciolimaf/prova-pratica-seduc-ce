import { describe, expect, it } from "vitest";
import { ROUTE_PATHS, ROUTES } from "../src/router";
import { TABS } from "../src/modules/shell";

describe("rotas", () => {
  it("cada aba do cabeçalho tem uma rota, e cada rota tem uma aba", () => {
    const tabPaths = TABS.map((tab) => tab.to);
    expect([...ROUTE_PATHS].sort()).toEqual([...tabPaths].sort());
    expect(ROUTES).toHaveLength(ROUTE_PATHS.length);
  });
});
