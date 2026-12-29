import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests",
  testMatch: "**/*.spec.ts",
  timeout: 90000,
  expect: { timeout: 6000 },
  workers: 3,
  fullyParallel: true,
  reporter: [
    ["list"],
    ["html", { open: "never" }],
    ["json", { outputFile: "test-results/results.json" }],
  ],
  use: {
    baseURL: process.env.LIVE_URL || "http://localhost:4173/",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  webServer: process.env.LIVE_URL
    ? undefined
    : {
        command: "npm run preview -- --port 4173 --strictPort",
        url: "http://localhost:4173",
        reuseExistingServer: !process.env.CI,
      },
});
