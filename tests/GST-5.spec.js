import { test, expect, login, createProduct, data } from "./story.js";
// GST-5 : Editor, DELETE /api/products/:id
// Tester l’annulation puis la suppression et la conservation du journal.
test("GST-5 : Suppression de produit", async ({ page }) => {
  await login(page);
  const item = await createProduct(page);
  await page.goto("/");
  await page.locator("nav").getByText("Produits").click();
  const row = page.locator("tbody tr").filter({ hasText: "TEST" });
  await row.getByTitle("Supprimer").click();
  await page.getByText("Annuler").click();
  await expect(row).toBeVisible();
  expect(
    (await page.request.delete("/api/products/" + item.id)).ok(),
  ).toBeTruthy();
  const state = await data(page);
  expect(state.products.some((p) => p.id === item.id)).toBeFalsy();
  expect(state.movements[0].ref).toBe("TEST");
});
