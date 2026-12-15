import { test, expect, login } from "./story.js";
// GST-7 : Listing, normalize
// Tester accents, espaces, casse et absence de résultat.
test("GST-7 : Recherche", async ({ page }) => {
  await login(page);
  await page.goto("/");
  await page.locator("nav").getByText("Produits").click();
  const search = page.locator(".search input");
  await search.fill("  ECRAN  ");
  await expect(page.locator("tbody")).toContainText("Écran Dell");
  await search.fill("prd-001");
  await expect(page.locator("tbody tr")).toHaveCount(1);
  await search.fill("introuvable");
  await expect(page.locator("tbody")).toContainText("Aucun résultat");
});
