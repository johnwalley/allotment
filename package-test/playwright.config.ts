import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: ".",
  outputDir: "./.results",
  globalSetup: "./global-setup.ts",
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? [["list"], ["github"]] : "list",
  projects: [{ name: "chromium", use: devices["Desktop Chrome"] }],
});
