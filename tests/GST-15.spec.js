import { test, expect, login } from "./story.js";
// GST-15 : Login, POST /api/reset, matches
// Vérifier la révocation des sessions et l’usage unique du code.
test("GST-15 : Mot de passe", async ({ page }) => {
  await login(page, "lucas", "Stock123!");
  const fields = {
    login: "lucas",
    code: "Demo-Lucas-2026",
    password: "Nouveau123",
  };
  expect(
    (await page.request.post("/api/reset", { data: fields })).ok(),
  ).toBeTruthy();
  expect((await page.request.get("/api/data")).status()).toBe(401);
  expect(
    (await page.request.post("/api/reset", { data: fields })).status(),
  ).toBe(400);
  await login(page, "lucas", "Nouveau123");
});
