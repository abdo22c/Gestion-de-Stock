import { test, expect, login, data } from "./story.js";
// GST-14 : Editor, /api/categories
// Contrôler les doublons et la protection des catégories utilisées.
test("GST-14 : Catégories", async ({ page }) => {
  await login(page);
  const { categories, products } = await data(page);
  expect(
    (
      await page.request.post("/api/categories", {
        data: { name: categories[0].name },
      })
    ).status(),
  ).toBe(409);
  expect(
    (
      await page.request.delete("/api/categories/" + products[0].category)
    ).status(),
  ).toBe(409);
  expect((await data(page)).categories).toEqual(categories);
});
