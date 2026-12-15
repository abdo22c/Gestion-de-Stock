import { test, expect, login, createProduct, move } from "./story.js";
// GST-13 : Dashboard, src/Chart.jsx
// Comparer les totaux aux mouvements et changer la période.
test("GST-13 : Tableau de bord", async ({ page }) => {
  await login(page);
  const item = await createProduct(page);
  await move(page, item.id, "out", 1);
  await page.goto("/");
  await expect(page.locator(".stat b")).toHaveText([
    "17",
    "1 252",
    "393",
    "203",
  ]);
  await page.getByLabel("Période").selectOption("30");
  await expect(page.locator(".plot circle")).toHaveCount(60);
});
