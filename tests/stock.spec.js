import { test, expect } from "@playwright/test";
const field = (p, name) => p.locator('[name="' + name + '"]');
const button = (p, name) => p.getByRole("button", { name, exact: true }).click();
const nav = (p, text) => p.locator("nav button").filter({ hasText: text }).click();
const row = (p, text) => p.locator("tbody tr").filter({ hasText: text });
async function login(p, user = "admin", pass = "Admin123!") {
  await p.goto("/");
  await field(p, "login").fill(user);
  await field(p, "password").fill(pass);
  await button(p, "Se connecter");
  await expect(p.locator("h1")).toHaveText("Tableau de bord");
}
async function save(p) {
  await button(p, "Enregistrer");
  await expect(p.locator("dialog")).toHaveCount(0);
}
async function remove(p, text) {
  await row(p, text).getByTitle("Supprimer").click();
  await p.locator("dialog .delete").click();
  await expect(row(p, text)).toHaveCount(0);
}

test("GST-2 : refus, connexion, restauration et déconnexion", async ({ page: p }) => {
  await p.goto("/");
  await field(p, "login").fill("admin");
  await field(p, "password").fill("incorrect");
  await button(p, "Se connecter");
  await expect(p.getByRole("alert")).toContainText("incorrect");
  await login(p);
  await p.reload();
  await expect(p.locator("h1")).toHaveText("Tableau de bord");
  await button(p, "Déconnexion");
  await expect(p.locator("h1")).toHaveText("Connexion");
  expect((await p.request.get("/api/data")).status()).toBe(401);
});

test("GST-13 : indicateurs et graphique sur ordinateur et mobile", async ({ page: p }) => {
  await login(p);
  await expect(p.locator(".stat b")).toHaveText(["16", "1 248", "388", "202"]);
  await p.screenshot({ path: "test-results/dashboard.png" });
  await p.getByLabel("Période").selectOption("14");
  await expect(p.locator("circle").and(p.locator(".plot circle"))).toHaveCount(28);
  await p.setViewportSize({ width: 375, height: 820 });
  expect(
    await p.locator("tbody tr:first-child td:first-child strong").evaluate((el) => el.offsetHeight),
  ).toBeLessThan(45);
  await p.screenshot({ path: "test-results/mobile.png", fullPage: true });
  expect(await p.locator("body").evaluate((el) => el.scrollWidth)).toBe(375);
  await p.getByTitle("Menu").click();
  await nav(p, "Produits");
  await expect(row(p, "PRD-001")).toBeVisible();
});

test("GST-6, GST-7 : catalogue, recherche par nom, référence et catégorie", async ({ page: p }) => {
  await login(p);
  await nav(p, "Produits");
  await expect(p.locator("tbody tr")).toHaveCount(16);
  await p.locator(".search input").fill("ecran");
  await expect(p.locator("tbody")).toContainText("Écran Dell");
  await p.locator(".search input").fill("prd-001");
  await expect(p.locator("tbody tr")).toHaveCount(1);
  await p.getByLabel("Filtrer").selectOption({ label: "Mobilier" });
  await expect(p.locator("tbody")).toContainText("Aucun résultat");
});
test("GST-14, GST-11 : créer, modifier, supprimer et protéger les fiches liées", async ({ page: p }) => {
  await login(p);
  for (const [page, add] of [
    ["Catégories", "Ajouter une catégorie"],
    ["Fournisseurs", "Ajouter un fournisseur"],
  ]) {
    await nav(p, page);
    await button(p, add);
    await field(p, "name").fill("Essai");
    if (page === "Fournisseurs") {
      await field(p, "email").fill("test@test.fr");
      await field(p, "phone").fill("0123456789");
    }
    await save(p);
    await row(p, "Essai").getByTitle("Modifier").click();
    await field(p, "name").fill("Modifié");
    await save(p);
    await remove(p, "Modifié");
    await p.getByTitle("Supprimer").first().click();
    await p.locator("dialog .delete").click();
    await expect(p.getByRole("alert")).toContainText("utilisée");
    await button(p, "Annuler");
  }
});
test("GST-3, GST-4, GST-5, GST-8, GST-9, GST-10, GST-12 : cycle complet du stock", async ({
  page: p,
}) => {
  await login(p);
  await nav(p, "Produits");
  await button(p, "Ajouter un produit");
  await field(p, "name").fill("Tablette");
  await field(p, "ref").fill("PRD-001");
  await field(p, "category").selectOption({ label: "Informatique" });
  await field(p, "supplier").selectOption({ label: "Bureau Plus" });
  await field(p, "stock").fill("5");
  await button(p, "Enregistrer");
  await expect(p.getByRole("alert")).toContainText("existe déjà");
  await field(p, "ref").fill("TAB-TEST");
  await save(p);
  await row(p, "Tablette").getByTitle("Modifier").click();
  await field(p, "name").fill("Tablette tactile");
  await save(p);
  await nav(p, "Alertes");
  const item = row(p, "Tablette tactile");
  await expect(item).toContainText("Bureau Plus");
  await item.getByTitle("Nouveau mouvement").click();
  await field(p, "quantity").fill("8");
  await save(p);
  await expect(item).toHaveCount(0);
  await nav(p, "Produits");
  await expect(item.locator(".badge")).toHaveText("13");
  await item.getByTitle("Nouveau mouvement").click();
  await field(p, "type").selectOption("out");
  await field(p, "quantity").fill("14");
  await button(p, "Enregistrer");
  await expect(p.getByRole("alert")).toContainText("insuffisant");
  await field(p, "quantity").fill("13");
  await save(p);
  await expect(item.locator(".badge")).toHaveText("0");
  await remove(p, "Tablette tactile");
  await nav(p, "Mouvements");
  await p.locator(".search input").fill("TAB-TEST");
  await expect(p.locator("tbody tr")).toHaveCount(3);
  await expect(p.locator("tbody tr").first()).toContainText("−13");
  await p.getByLabel("Filtrer").selectOption("in");
  await expect(p.locator("tbody tr")).toHaveCount(2);
});
test("GST-16, GST-15 : créer, modifier, réinitialiser, contrôler les droits et supprimer", async ({
  page: p,
}) => {
  await login(p);
  await nav(p, "Employés");
  await button(p, "Ajouter un employé");
  await field(p, "name").fill("Alice");
  await field(p, "login").fill("alice");
  await field(p, "password").fill("Premier123");
  await button(p, "Enregistrer");
  const code = await p.locator("code").innerText();
  await button(p, "Terminer");
  await row(p, "Alice").getByTitle("Modifier").click();
  await field(p, "name").fill("Alice Dupont");
  await save(p);
  await button(p, "Déconnexion");
  await button(p, "Mot de passe oublié ?");
  await field(p, "login").fill("alice");
  await field(p, "password").fill("Nouveau123");
  await field(p, "code").fill("erreur");
  await button(p, "Réinitialiser");
  await expect(p.getByRole("alert")).toContainText("incorrect");
  await field(p, "code").fill(code);
  await button(p, "Réinitialiser");
  await button(p, "Terminer");
  expect(
    (
      await p.request.post("/api/reset", { data: { login: "alice", code, password: "Encore123" } })
    ).status(),
  ).toBe(400);
  await login(p, "alice", "Nouveau123");
  await expect(p.locator("header")).toContainText("Alice Dupont");
  await expect(p.locator("nav")).not.toContainText("Employés");
  expect((await p.request.post("/api/users", { data: {} })).status()).toBe(403);
  await button(p, "Déconnexion");
  await login(p);
  await nav(p, "Employés");
  await remove(p, "Alice Dupont");
});

test("GST-2, GST-8 : un employé de démonstration enregistre une entrée", async ({ page }) => {
  await login(page, "lucas", "Stock123!");
  await button(page, "Nouveau mouvement");
  await field(page, "product").selectOption("1");
  await field(page, "quantity").fill("0");
  await button(page, "Enregistrer");
  expect(await field(page, "quantity").evaluate(input => input.validationMessage)).toContain("entier");
  await field(page, "quantity").fill("2");
  await save(page);
  await expect(page.locator("tbody tr").first()).toContainText("Lucas Bernard");
  await expect(page.locator(".stat b").nth(1)).toHaveText("1 250");
});
