import { defineConfig, devices } from "@playwright/test";
/** Tests that change the database can point at a copy: TEST_URL=http://localhost:3101 DATABASE_URL=... */
const URL = process.env.TEST_URL ?? "http://localhost:3100";
export default defineConfig({
  testDir: "tests/e2e", fullyParallel: true, workers: 4, timeout: 30_000, reporter: "list",
  use: { baseURL: URL },
  projects: [{ name: "desktop", testIgnore: /(admin|booking)\.spec/, use: { ...devices["Desktop Chrome"] } }, { name: "phone", testIgnore: /(admin|booking)\.spec/, use: { ...devices["Pixel 7"] } },
    // Changes the database, so it runs after the others.
    { name: "admin", testMatch: /(admin|booking)\.spec/, dependencies: ["desktop", "phone"], use: { ...devices["Desktop Chrome"] } }],
  webServer: { command: "pnpm start", url: URL, reuseExistingServer: true },
});
