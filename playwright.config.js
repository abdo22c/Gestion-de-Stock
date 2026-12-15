import { defineConfig } from "@playwright/test";
const baseURL = "http://127.0.0.1:3198";
export default defineConfig({
  testDir: "tests",
  workers: 1,
  use: {
    baseURL,
    channel: process.env.BROWSER_CHANNEL || "chrome",
    viewport: { width: 1440, height: 990 },
  },
  webServer: { command: "node server.js", url: baseURL, env: { PORT: "3198", STOCK_DB: ":memory:" } },
});
