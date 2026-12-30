import { defineConfig } from "@playwright/test";

/**
 * Playwright Test is only the runner here: the tests drive an Android emulator through Appium.
 * One worker, because all tests share one phone. No retries: a test that needs a second try is a
 * finding, not noise (REQ-RUN-003).
 */
export default defineConfig({
  testDir: "tests",
  workers: 1,
  retries: 0,
  forbidOnly: Boolean(process.env.CI),
  timeout: 180_000,
  expect: { timeout: 20_000 },
  reporter: [
    ["list"],
    ["html", { outputFolder: "playwright-report", open: "never" }],
    ["json", { outputFile: "reports/results.json" }],
    ["junit", { outputFile: "reports/junit.xml" }],
  ],
});
