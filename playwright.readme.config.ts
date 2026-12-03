// Makes the screenshots and the GIF in the README: `npm run readme-images`
//
// Uses the same production build, test database and setup as the end-to-end
// tests, so the images always show the app as it really is. Nothing real is
// touched: the test database is emptied and filled with sample data.
import { defineConfig, devices } from "@playwright/test";
import baseConfig from "./playwright.config";

export default defineConfig({
  ...baseConfig,
  testDir: "./readme",
  retries: 0,
  reporter: "list",
  timeout: 120_000,
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
});
