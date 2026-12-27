import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { afterEach, beforeAll, expect, it, vi } from "vitest";
import * as schema from "@/db/schema";

let db: ReturnType<typeof drizzle<typeof schema>>;
beforeAll(async () => { db = drizzle(new PGlite(), { schema, casing: "snake_case" }); await migrate(db, { migrationsFolder: "drizzle" }); });
afterEach(() => { vi.unstubAllEnvs(); vi.resetModules(); });
const load = async (screen: string, url: string) => { vi.resetModules(); vi.stubEnv("OTP_ON_SCREEN", screen); vi.stubEnv("SITE_URL", url); return import("@/lib/otp"); };

it("shows codes on screen only when asked to, on this computer", async () => {
  const here = await load("1", "http://localhost:3100");
  await here.deliver("919876543210", "123456");
  expect([here.takeShown("919876543210"), here.takeShown("919876543210")]).toEqual(["123456", undefined]);
  expect([here.DEMO_NUMBER, "919000000002", "919876543210"].map(here.isDemo)).toEqual([true, false, false]);
  for (const [screen, url] of [["", "http://localhost:3100"], ["0", "http://localhost:3100"], ["1", "https://tripquickly.in"], ["1", "http://localhost.evil.example"], ["1", "https://localhost:3100"]] as const) {
    const m = await load(screen, url);
    expect(m.codesOnScreen(), `${screen} ${url}`).toBe(false);
    expect(m.isDemo(m.DEMO_NUMBER), `${screen} ${url}`).toBe(false); // No fixed code on a public site.
    await expect(m.deliver("919876543210", "123456")).rejects.toThrow("No SMS service");
    expect(m.takeShown("919876543210")).toBeUndefined();
  }
});
it("limits codes for one number, even from many addresses at once, and recovers", async () => {
  const { maySendCode, CODE_LIMITS } = await load("", ""), now = new Date();
  const all = await Promise.all(Array.from({ length: 12 }, (_, i) => maySendCode(db, "1", `ip${i}`, now)));
  expect(all.filter(Boolean).length).toBeLessThanOrEqual(CODE_LIMITS.number);
  expect(await maySendCode(db, "1", "new", now)).toBe(false);
  expect(await maySendCode(db, "2", "new", now)).toBe(true);
  expect(await maySendCode(db, "1", "new", new Date(now.getTime() + 61 * 60_000))).toBe(true);
  for (let i = 0; i < CODE_LIMITS.address; i++) await maySendCode(db, `n${i}`, "one", now);
  expect(await maySendCode(db, "other", "one", now)).toBe(false);
});
it("never shows a stand-in email", async () => {
  const { realEmail, standInEmail } = await load("", "");
  expect([realEmail(standInEmail("919876543210")), realEmail("a@b.in")]).toEqual([null, "a@b.in"]);
});
