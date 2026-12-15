import { test, expect, login } from "./story.js";
// GST-2 : Login, App, POST /api/login
// Vérifier le refus, la redirection et la fermeture de session.
test("GST-2 : Connexion", async ({ page }) => {
  await login(page);
  await page.goto("/");
  await expect(page.locator("h1")).toHaveText("Tableau de bord");
  await page.getByText("Déconnexion").click();
  await expect(page.locator("h1")).toHaveText("Connexion");
  expect((await page.request.get("/api/data")).status()).toBe(401);
});
