import { test, expect, login, data } from "./story.js";
// GST-11 : Editor, /api/suppliers
// Tester les coordonnées et le refus d’une suppression liée.
test("GST-11 : Fournisseurs", async ({ page }) => {
  await login(page);
  const supplier = { name: "Exemple", phone: "123", email: "invalide" };
  expect(
    (await page.request.post("/api/suppliers", { data: supplier })).status(),
  ).toBe(400);
  supplier.email = "contact@example.org";
  expect(
    (await page.request.post("/api/suppliers", { data: supplier })).ok(),
  ).toBeTruthy();
  const state = await data(page);
  expect(state.suppliers).toContainEqual(expect.objectContaining(supplier));
  expect(
    (
      await page.request.delete("/api/suppliers/" + state.products[0].supplier)
    ).status(),
  ).toBe(409);
});
