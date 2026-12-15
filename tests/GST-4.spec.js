import { test, expect, login, createProduct, data, product } from "./story.js";
// GST-4 : Editor, PUT /api/products/:id
// Vérifier que modifier une fiche ne change jamais le stock.
test("GST-4 : Modification de produit", async ({ page }) => {
  await login(page);
  const item = await createProduct(page);
  const result = await page.request.put("/api/products/" + item.id, {
    data: { ...product, name: "Tablette Pro", stock: 100 },
  });
  expect(result.ok()).toBeTruthy();
  expect((await data(page)).products[0]).toMatchObject({
    name: "Tablette Pro",
    stock: 5,
  });
});

