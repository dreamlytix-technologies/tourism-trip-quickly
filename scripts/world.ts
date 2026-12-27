// Saves pictures of the 3D world for before it loads and for the tops of other pages, and the share image. Run with the site running, then rebuild.
import { chromium } from "@playwright/test";
import { mkdirSync } from "node:fs";
import sharp from "sharp";
mkdirSync("public/world", { recursive: true });
const b = await chromium.launch({ args: ["--use-angle=metal", "--enable-gpu"] });
await Promise.all((["light", "dark"] as const).map(async (colorScheme) => {
  const page = await b.newPage({ viewport: { width: 1600, height: 1000 }, colorScheme });
  await page.goto("http://localhost:3100");
  await page.locator("[data-world=live]").waitFor({ timeout: 30_000 });
  if (colorScheme === "light") {
    await page.waitForTimeout(2500);
    await page.addStyleTag({ content: "header{visibility:hidden} body>div:last-of-type,[data-world]>:last-child,[data-world] nav,[data-world] button{opacity:0!important}" });
  } else await page.addStyleTag({ content: "header{visibility:hidden} body>div:last-of-type,[data-world]>:last-child,[data-world] nav,[data-world] button{opacity:0!important}" });
  for (let i = 0; i < 6; i++) {
    await page.evaluate((n) => { const s = document.querySelectorAll("[data-stop]")[n]!, r = s.getBoundingClientRect(); scrollTo({ top: n ? scrollY + r.top + r.height / 2 - innerHeight / 2 : 0, behavior: "instant" }); }, i);
    await page.waitForTimeout(3000);
    const shot = await page.screenshot();
    await sharp(shot).webp({ quality: 74 }).toFile(`public/world/${colorScheme === "light" ? "day" : "night"}-${i}.webp`);
    await sharp(shot).extract({ left: i === 0 ? 450 : 400, top: 0, width: 800, height: 1000 }).resize(640).webp({ quality: 66 }).toFile(`public/world/${colorScheme === "light" ? "day" : "night"}-${i}-phone.webp`);
    if (i === 0 && colorScheme === "light") {
      const bg = (await sharp(shot).resize(1200, 630).jpeg({ quality: 88 }).toBuffer()).toString("base64"), share = await b.newPage({ viewport: { width: 1200, height: 630 } });
      await share.goto("http://localhost:3100/about");
      await share.evaluate((src) => { document.body.innerHTML = `<div style="position:fixed;inset:0;z-index:99;color:#1d1747;background:url(data:image/jpeg;base64,${src})"><p class="display" style="font-size:118px;line-height:.9;padding:56px 0 0 60px;max-width:800px">Snow to sea, let’s go</p><p style="font-size:32px;font-weight:600;padding:18px 62px">Trip Quickly. Group tours from Kolkata.</p></div>`; }, bg);
      await share.waitForTimeout(700); await sharp(await share.screenshot()).jpeg({ quality: 84 }).toFile("public/og.jpg"); await share.close();
    }
  }
}));
await b.close();
