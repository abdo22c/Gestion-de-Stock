import { test, expect, login, data } from "./story.js";
// GST-16 : Editor, /api/users
// Vérifier les droits de lecture et d’écriture côté serveur.
test("GST-16 : Comptes employés", async ({ page }) => {
  await login(page, "lucas", "Stock123!");
  expect((await data(page)).users).toEqual([]);
  expect((await page.request.delete("/api/users/1")).status()).toBe(403);
  expect(
    (
      await page.request.put("/api/users/2", {
        data: { name: "Test", login: "test" },
      })
    ).status(),
  ).toBe(403);
  await login(page);
  expect((await page.request.delete("/api/users/1")).status()).toBe(400);
});
