import { test, expect, login, createProduct, data, product } from "./story.js";
// GST-3 : Editor, POST /api/products
// Contrôler la référence unique et la création du stock initial.
test("GST-3 : Ajout de produit", async ({ page }) => {
  await login(page);
  await createProduct(page);
  expect((await data(page)).movements[0]).toMatchObject({
    ref: "TEST",
    quantity: 5,
    type: "in",
  });
  expect(
    (await page.request.post("/api/products", { data: product })).status(),
  ).toBe(409);
  expect((await data(page)).products).toHaveLength(17);
});
