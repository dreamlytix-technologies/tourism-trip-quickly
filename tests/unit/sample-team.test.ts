import { afterEach, expect, it, vi } from "vitest";
afterEach(() => { vi.unstubAllEnvs(); vi.resetModules(); });
it("made-up branch staff never show on a live site", async () => {
  for (const [url, people] of [["http://localhost:3100", 2], ["https://tripquickly.example", 0], ["http://localhost.evil.example", 0]] as const) {
    vi.resetModules(); vi.stubEnv("SITE_URL", url);
    expect((await import("@/lib/sample-team")).sampleStaff(0)).toHaveLength(people);
  }
});
