import { test, expect, login, createProduct, move } from "./story.js";
// GST-12 : App, Dashboard, Listing
// Tester le seuil exact, le réapprovisionnement et le retour de l’alerte.
test("GST-12 : Alertes", async ({ page }) => {
  await login(page);
  const item = await createProduct(page);
  await page.goto("/");
  await page.locator("nav").getByText("Alertes de stock").click();
  await expect(page.getByText("TEST", { exact: true })).toBeVisible();
  await move(page, item.id, "in", 1);
  await page.reload();
  await page.locator("nav").getByText("Alertes de stock").click();
  await expect(page.locator("tbody tr")).toHaveCount(4);
  await move(page, item.id, "out", 1);
  await page.reload();
  await page.locator("nav").getByText("Alertes de stock").click();
  await expect(page.getByText("TEST", { exact: true })).toBeVisible();
});
