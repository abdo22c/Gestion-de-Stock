import { test, expect, login, createProduct, move } from "./story.js";
// GST-10 : History, Listing, record
// Vérifier les filtres, la référence, l’ordre et le signe des quantités.
test("GST-10 : Historique", async ({ page }) => {
  await login(page);
  const item = await createProduct(page);
  await move(page, item.id, "out", 2);
  await page.goto("/");
  await page.locator("nav").getByText("Mouvements").click();
  await page.locator(".search input").fill("TEST");
  await expect(page.locator("tbody tr")).toHaveCount(2);
  await expect(page.locator("tbody tr").first()).toContainText("−2");
  await page.getByLabel("Filtrer").selectOption("in");
  await expect(page.locator("tbody tr")).toHaveCount(1);
  await expect(page.locator("tbody")).toContainText("+5");
});
