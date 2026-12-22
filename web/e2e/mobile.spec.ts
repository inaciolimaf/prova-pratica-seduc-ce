import { expect, test } from "@playwright/test";
import { ROUTE_PATHS } from "../src/router";
import { mockApi } from "./api-mock";

/** At 390 x 844 no screen scrolls sideways: the page is as wide as the phone. */
for (const path of ROUTE_PATHS) {
  test(`rota ${path} sem rolagem horizontal em 390 px`, async ({ page }) => {
    await mockApi(page);
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });
}
