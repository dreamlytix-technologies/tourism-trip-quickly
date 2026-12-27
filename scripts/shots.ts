// Saves screenshots for visual review: tsx scripts/shots.ts <folder>
import { chromium, devices } from "@playwright/test";
const out = process.argv[2] ?? "test-results/shots";
const pages = (process.argv[3] ?? "/,/tours,/tours/kashmir-10d,/tours/maldives-5d,/hotels,/gallery,/branches,/contact,/cancellation").split(",");
const colorScheme = (process.argv[4] ?? "light") as "light" | "dark";
const b = await chromium.launch({ args: ["--use-angle=metal", "--enable-gpu"] });
await Promise.all([["desktop", { viewport: { width: 1440, height: 900 } }], ["phone", { ...devices["Pixel 7"], deviceScaleFactor: 1.5 }]].map(async ([name, o]) => {
  const c = await b.newContext({ ...(o as object), colorScheme }), page = await c.newPage();
  for (const p of pages) {
    await page.goto(`http://localhost:3100${p}`);
    const n = p.replaceAll("/", "_") || "_";
    if (p === "/") { await page.mouse.wheel(0, 1); await page.locator("[data-world=live]").waitFor({ timeout: 25_000 }); for (let i = 1; i < 6; i++) { await page.evaluate((k) => { const r = document.querySelectorAll("[data-stop]")[k]!.getBoundingClientRect(); scrollTo({ top: scrollY + r.top + r.height / 2 - innerHeight / 2, behavior: "instant" }); }, i); await page.waitForTimeout(2200); await page.screenshot({ path: `${out}/${colorScheme}_${name}_w${i}.png` }); } await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" })); await page.waitForTimeout(2500); console.log(name, await page.locator("[data-world]").getAttribute("data-world")); }
    await page.screenshot({ path: `${out}/${colorScheme}_${name}${n}.png` });
    await page.evaluate(async () => { for (let y = 0; y < Math.min(document.body.scrollHeight, 12000); y += 700) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 40)); } scrollTo(0, 0); });
    const h = Math.min(await page.evaluate(() => document.body.scrollHeight), p === "/" ? 14000 : 7000);
    await page.screenshot({ path: `${out}/${colorScheme}_${name}${n}full.png`, fullPage: true, scale: "css", clip: { x: 0, y: 0, width: page.viewportSize()!.width, height: h } });
  }
}));
await b.close();
