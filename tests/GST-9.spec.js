import { test, expect, login, data, move } from "./story.js";
// GST-9 : Editor, POST /api/movements, transaction
// Tester un dépassement puis une sortie égale au disponible.
test("GST-9 : Sorties", async ({ page }) => {
  await login(page);
  const before = await data(page);
  const item = before.products[0];
  expect((await move(page, item.id, "out", item.stock + 1)).status()).toBe(400);
  expect((await data(page)).movements).toEqual(before.movements);
  expect((await move(page, item.id, "out", item.stock)).ok()).toBeTruthy();
  expect((await data(page)).products[0].stock).toBe(0);
});
