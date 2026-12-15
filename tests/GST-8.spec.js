import { test, expect, login, data, move } from "./story.js";
// GST-8 : Editor, POST /api/movements, record
// Tester la quantité et l’auteur d’une entrée employé.
test("GST-8 : Entrées", async ({ page }) => {
  await login(page, "lucas", "Stock123!");
  const item = (await data(page)).products[0];
  expect((await move(page, item.id, "in", 4)).ok()).toBeTruthy();
  const state = await data(page);
  expect(state.products[0].stock).toBe(item.stock + 4);
  expect(state.movements[0]).toMatchObject({
    type: "in",
    author: "Lucas Bernard",
    quantity: 4,
  });
});
