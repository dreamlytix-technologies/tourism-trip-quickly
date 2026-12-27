import { afterEach, expect, it, vi } from "vitest";
afterEach(() => { vi.unstubAllEnvs(); vi.resetModules(); });
it("shows made-up reviews only when asked to, on this computer, without a Google key", async () => {
  const status = async (sample: string, url: string) => {
    vi.resetModules(); vi.stubEnv("REVIEWS_SAMPLE", sample); vi.stubEnv("SITE_URL", url); vi.stubEnv("GOOGLE_MAPS_API_KEY", ""); vi.stubEnv("GOOGLE_PLACE_IDS", "");
    return (await (await import("@/app/api/reviews/route")).GET()).status;
  };
  expect(await status("1", "http://localhost:3100")).toBe(200);
  for (const [sample, url] of [["", "http://localhost:3100"], ["1", "https://tripquickly.example"], ["1", "http://localhost.evil.example"]] as const) expect(await status(sample, url)).toBe(204);
});
