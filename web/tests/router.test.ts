import { describe, expect, it } from "vitest";
import { ACCOUNT_PATHS, ROUTE_PATHS, ROUTES } from "../src/router";
import { TABS } from "../src/modules/shell";

describe("rotas", () => {
  it("cada aba do cabeçalho tem uma rota, e cada rota tem uma aba", () => {
    const tabPaths = TABS.map((tab) => tab.to);
    for (const path of tabPaths) expect(ROUTE_PATHS).toContain(path);
    // The topic screen has a sample URL, no tab; the account screens have no tab either.
    expect(ROUTE_PATHS).toHaveLength(tabPaths.length + 1 + ACCOUNT_PATHS.length);
    expect(ROUTES).toHaveLength(ROUTE_PATHS.length);
  });
});
