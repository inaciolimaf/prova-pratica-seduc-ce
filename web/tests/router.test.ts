import { describe, expect, it } from "vitest";
import { ROUTE_PATHS, ROUTES } from "../src/router";
import { TABS } from "../src/modules/shell";

describe("rotas", () => {
  it("cada aba do cabeçalho tem uma rota, e cada rota tem uma aba", () => {
    const tabPaths = TABS.map((tab) => tab.to);
    for (const path of tabPaths) expect(ROUTE_PATHS).toContain(path);
    expect(ROUTE_PATHS).toHaveLength(tabPaths.length + 1); // the topic screen has a sample URL, no tab
    expect(ROUTES).toHaveLength(ROUTE_PATHS.length);
  });
});
