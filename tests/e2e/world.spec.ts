import { expect, test } from "@playwright/test";
// These need the computer's real graphics chip, so they skip where there is none.
test.use({ launchOptions: { args: ["--enable-gpu", ...(process.platform === "darwin" ? ["--use-angle=metal"] : [])] } });

test("the 3D world loads without errors", async ({ page }) => {
  const problems: string[] = [];
  page.on("console", (m) => { if (m.type() === "error") problems.push(m.text()); });
  page.on("pageerror", (e) => problems.push(e.message));
  await page.goto("/");
  test.skip(await page.evaluate(() => { const gl = document.createElement("canvas").getContext("webgl2"), i = gl?.getExtension("WEBGL_debug_renderer_info"); return !gl || !i || /swiftshader|llvmpipe|software/i.test(String(gl.getParameter(i.UNMASKED_RENDERER_WEBGL))); }), "no graphics chip");
  await page.mouse.wheel(0, 200);
  await expect(page.locator("[data-world]")).toHaveAttribute("data-world", "live", { timeout: 20_000 });
  await expect(page.getByRole("button", { name: /(pause|play) motion/i })).toHaveCount(0);
  expect(problems).toEqual([]);
});
