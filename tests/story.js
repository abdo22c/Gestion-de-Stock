import { test as base, expect } from "@playwright/test";
import { fork } from "node:child_process";
import { once } from "node:events";
export { expect };

// Une base SQLite temporaire et un port libre par story.
export const test = base.extend({
  baseURL: async ({}, use) => {
    const child = fork("server.js", [], {
      env: { ...process.env, PORT: "0", STOCK_DB: ":memory:" },
    });
    try {
      const [port] = await once(child, "message");
      await use("http://127.0.0.1:" + port);
    } finally {
      child.kill();
    }
  },
});
export async function login(page, login = "admin", password = "Admin123!") {
  const response = await page.request.post("/api/login", {
    data: { login, password },
  });
  expect(response.ok()).toBeTruthy();
}
export async function data(page) {
  const response = await page.request.get("/api/data");
  expect(response.ok()).toBeTruthy();
  return response.json();
}
export const product = {
  name: "Tablette",
  ref: "TEST",
  category: 1,
  supplier: 1,
  minimum: 5,
  stock: 5,
};
export async function createProduct(page) {
  const result = await page.request.post("/api/products", { data: product });
  expect(result.ok()).toBeTruthy();
  return (await data(page)).products.find((p) => p.ref === product.ref);
}
export function move(page, product, type, quantity) {
  return page.request.post("/api/movements", {
    data: { product, type, quantity },
  });
}
