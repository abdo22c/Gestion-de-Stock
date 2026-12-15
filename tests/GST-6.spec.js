import { test, expect, login, data } from "./story.js";
// GST-6 : Listing, Table, GET /api/data
// Comparer la liste avec SQLite, sur ordinateur et téléphone.
test("GST-6 : Liste des produits", async ({ page }) => {
  await login(page);
  await page.goto("/");
  await page.locator("nav").getByText("Produits").click();
  await expect(page.locator("tbody tr")).toHaveCount(
    (await data(page)).products.length,
  );
  await page.setViewportSize({ width: 375, height: 800 });
  await expect(page.getByText("PRD-001")).toBeVisible();
  expect(await page.locator("body").evaluate((el) => el.scrollWidth)).toBe(375);
});
