import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { randomInt } from "node:crypto";
import { Client } from "pg";

const PAGES = ["/", "/domestic", "/international", "/domestic?category=honeymoon", "/international?q=bali", "/domestic?q=zzz", "/tours/kashmir-10d", "/tours/maldives-5d", "/tours/gangtok-3d", "/hotels", "/offers", "/gallery", "/about", "/branches", "/cancellation", "/privacy", "/terms", "/credits"];

for (const colorScheme of ["light", "dark"] as const) for (const path of PAGES) test(`${path} in ${colorScheme} mode is accessible, quiet and fits the screen`, async ({ page }) => {
  const problems: string[] = [];
  page.on("console", (m) => { if (["error", "warning"].includes(m.type())) problems.push(m.text()); });
  page.on("pageerror", (e) => problems.push(String(e)));
  await page.emulateMedia({ reducedMotion: "reduce", colorScheme });
  await page.goto(path, { waitUntil: "networkidle" });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width);
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes.slice(0, 3).map((n) => n.target).join(" | ")}`)).toEqual([]);
  expect(problems).toEqual([]);
});

test("a visitor finds a tour and their enquiry is saved once", async ({ page }, info) => {
  await page.setExtraHTTPHeaders({ "x-real-ip": `10.${randomInt(255)}.${randomInt(255)}.${randomInt(255)}` });
  const name = `Test ${info.project.name} ${Date.now()}`;
  await page.goto("/domestic");
  await page.getByLabel("Place", { exact: true }).fill("kashmir");
  await page.getByRole("combobox", { name: "Budget per person" }).click();
  await page.getByRole("option", { name: "Up to ₹20,000" }).click();
  await page.locator("#find").getByRole("button", { name: "Search" }).click();
  await expect(page).toHaveURL(/q=kashmir&budget=20000/);
  await page.getByRole("link", { name: "Kashmir", exact: true }).first().click();
  await expect(page.getByRole("heading", { level: 1, name: "Kashmir" })).toBeVisible();
  await page.getByLabel("Your name").fill(name);
  await page.getByLabel("Phone number").fill("call me");
  await page.getByRole("button", { name: "Send enquiry" }).click();
  await expect(page.getByText("Use digits only")).toBeVisible();
  await expect(page.locator("form p").getByText("Choose a branch.")).toBeVisible();
  await page.getByLabel("Nearest branch").selectOption("Howrah");
  await expect(page.getByLabel("Your name")).toHaveValue(name);
  await page.getByLabel("Phone number").fill("98765 43210");
  await page.getByRole("button", { name: "Send enquiry" }).dblclick();
  await expect(page.getByText("Enquiry sent")).toBeVisible();
  const db = new Client(process.env.DATABASE_URL ?? "postgres://postgres:postgres@localhost:5439/tripquickly");
  await db.connect();
  const { rows } = await db.query("select phone, branch, subject, source from enquiry where name = $1", [name]);
  await db.query("delete from enquiry where name = $1", [name]);
  await db.end();
  expect(rows).toEqual([{ phone: "9876543210", branch: "Howrah", subject: expect.stringContaining("Kashmir"), source: expect.stringContaining("/tours/kashmir") }]);
});

test("the search waits for its button, and an empty result offers a way on", async ({ page }) => {
  await page.goto("/international");
  const budget = page.getByRole("combobox", { name: "Budget per person" }), kind = page.getByRole("combobox", { name: "Kind of trip" });
  await expect(page.getByRole("combobox")).toHaveCount(await page.getByRole("combobox", { name: /^(Kind of trip|Budget per person|Month)$/ }).count());
  // Search comes after every choice, and never sticks out of the box.
  for (const width of [390, 800, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    const [last, search, box] = await Promise.all([page.getByRole("combobox").last().boundingBox(), page.locator("#find").getByRole("button", { name: "Search" }).boundingBox(), page.locator("#find form").boundingBox()]);
    expect(width < 1024 ? search!.y > last!.y - 1 : search!.x > last!.x + last!.width, `${width}px`).toBe(true);
    expect(search!.x + search!.width, `${width}px`).toBeLessThan(box!.x + box!.width);
  }
  await budget.click();
  await page.getByRole("option", { name: "Up to ₹50,000" }).click();
  await expect(budget).toBeFocused();
  await expect(budget).toHaveText("Up to ₹50,000");
  await kind.focus();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("h");
  await page.keyboard.press("o");
  await expect((await new AxeBuilder({ page }).include("#find").analyze()).violations.map((v) => v.id)).toEqual([]);
  await page.keyboard.press("Enter");
  await expect(kind).toHaveText("Honeymoon");
  await page.getByLabel("Place", { exact: true }).fill("a");
  await page.waitForTimeout(300); // Long enough for a search to have started by itself.
  await expect(page).toHaveURL(/\/international$/);
  await expect(page.getByRole("button", { name: "Clear search" })).toHaveCount(0);
  await page.locator("#find").getByRole("button", { name: "Search" }).click();
  await expect(page).toHaveURL(/\?q=a&category=honeymoon&budget=50000$/);
  await expect(page.getByRole("status")).toHaveText(/^\d+ tours? abroad$/);
  await kind.press("Enter");
  await page.keyboard.press("Home");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("listbox")).toHaveCount(0);
  await expect(kind).toHaveText("Honeymoon");
  await page.getByRole("button", { name: "Clear search" }).click();
  await expect(budget).toHaveText("Any budget");
  await expect(kind).toHaveText("Any kind");
  await expect(page.getByLabel("Place", { exact: true })).toHaveValue("");
  await page.goto("/international?region=southeast-asia"); // Shared links with a region still work.
  await expect(page.getByRole("status")).toHaveText(/^\d+ tours in Southeast Asia$/);
  await page.goto("/domestic?q=%25");
  await expect(page.getByRole("link", { name: "Ask on WhatsApp" })).toBeVisible();
});

test("hotels are asked about by WhatsApp or phone, and Branches has no form", async ({ page }) => {
  await page.goto("/hotels");
  await expect(page.getByRole("link", { name: "Check rooms at Best View on WhatsApp" })).toHaveAttribute("href", /^https:\/\/wa\.me\/\d+\?text=.*Best%20View/);
  await expect(page.getByRole("link", { name: "Call us about Best View" })).toHaveAttribute("href", /^tel:\+91\d{10}$/);
  await expect(page.locator('a[href*="/branches?hotel"]')).toHaveCount(0);
  await page.goto("/branches");
  await expect(page.locator("main form")).toHaveCount(0);
});

test("the about page tells the company's story, with portraits and working trip links", async ({ page }) => {
  await page.goto("/about");
  for (const name of ["How we grew", "How a trip with us works", "What the price covers", "Who runs Trip Quickly"]) await expect(page.getByRole("heading", { name })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Our offices" })).toHaveCount(0);
  await expect(page.locator('main img[src*="team"]')).toHaveCount(4);
  const kind = page.locator('main a[href*="?category="]').first(), count = (await kind.innerText()).match(/\d+/)![0]!;
  await kind.click();
  await expect(page.getByRole("status")).toHaveText(/^\d+ tours? (in India|abroad)$/);
  const other = page.getByRole("link", { name: /^See \d+ tours? (in India|abroad)$/ });
  const parts = [await page.getByRole("status").innerText(), ...(await other.allInnerTexts())].map((t) => Number(t.match(/\d+/)![0]));
  expect(parts.reduce((a, b) => a + b)).toBe(Number(count));
});

test("every branch on the home page is a call link that fits its row", async ({ page, isMobile }) => {
  await page.goto("/");
  const calls = page.locator('section[aria-labelledby="near"] li a');
  await expect(calls).toHaveCount(12);
  await expect(page.getByRole("link", { name: /^Call Raghunathganj \+91 89674 01433$/ })).toHaveAttribute("href", "tel:+918967401433");
  for (const width of isMobile ? [320, 361, 412] : [820, 1024, 1280, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    expect(await calls.evaluateAll((all) => all.filter((a) => a.scrollWidth > a.clientWidth).length), `${width}px`).toBe(0);
  }
});

test("old addresses move once to the right page", async ({ request }) => {
  for (const [from, to] of [["/tour/kashmir-4/", "/tours/kashmir-10d"], ["/tour/andaman", "/tours/andaman-7d"], ["/about-us/", "/about"], ["/offer", "/offers"], ["/notice", "/"], ["/notices", "/"],
    ["/holiday/?tour_category%5B%5D=tracking", "/domestic?category=trekking#find"], ["/holiday/?type=national", "/domestic"], ["/holiday/?searchplace=Goa", "/domestic?q=Goa#find"], ["/contact", "/branches"], ["/contact/", "/branches"]] as const) {
    const r = await request.get(from, { maxRedirects: 0 });
    expect([from, r.status(), r.headers()["location"]?.replace(/^http:\/\/[^/]+/, "")]).toEqual([from, 308, to]);
    expect((await request.get(to)).status()).toBe(200);
  }
  expect((await request.get("/tours/nowhere")).status()).toBe(404);
});

for (const path of ["/hotels", "/gallery", "/offers", "/domestic?category=honeymoon", "/domestic", "/international"]) test(`every photo on ${path} loads`, async ({ page }) => {
  await page.goto(path);
  if (path.includes("?")) await expect(page.getByRole("status")).toHaveText(/\d+ tours?/); // The search narrows the list once scripts run.
  const photos = await page.locator("main img").all();
  expect(photos.length).toBeGreaterThan(0);
  for (const img of photos) {
    await img.scrollIntoViewIfNeeded();
    await expect.poll(() => img.evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth > 0)).toBe(true);
  }
});

test("reduced motion shows still pictures and the page still works", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/", { waitUntil: "networkidle" });
  await expect(page.locator("[data-world]")).toHaveAttribute("data-world", "still");
  await expect(page.locator("canvas")).toHaveCount(0);
  await page.locator("#temples").getByRole("link", { name: /^Varanasi/ }).click();
  await expect(page).toHaveURL(/varanasi-3d/);
});

test("without a graphics chip the page keeps to still pictures", async ({ page }) => {
  await page.goto("/");
  await page.mouse.wheel(0, 200);
  await page.waitForTimeout(4000);
  await expect(page.locator("canvas")).toHaveCount(0);
  await expect(page.locator("[data-world]")).toHaveAttribute("data-world", "still");
});

test("trip tabs work with the keyboard", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("tab", { name: /Domestic/ }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("tab", { name: /International/ })).toBeFocused();
  await expect(page.getByRole("tab", { name: /International/ })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("tabpanel").getByRole("article")).toHaveCount(6);
});

test("banner slides have no arrow or pause buttons, and stop once one is picked", async ({ page }) => {
  await page.goto("/");
  const banner = page.getByRole("region", { name: "Featured tours" });
  await expect(banner.getByRole("heading", { name: "Kashmir" })).toBeVisible();
  await expect(banner.getByRole("button", { name: /slide/i })).toHaveCount(0);
  await banner.getByRole("button", { name: "Dubai" }).click();
  await expect(banner.getByRole("link", { name: /^See tour.*Dubai$/ })).toHaveAttribute("href", "/tours/dubai-5d");
  await expect(banner.getByRole("link")).toHaveCount(1);
  await page.mouse.move(2, 2);
  await page.waitForTimeout(8000);
  await expect(banner.getByRole("heading", { name: "Dubai" })).toBeVisible();
});

test("banner slides move on their own, but not with reduced motion", async ({ page }) => {
  const banner = page.getByRole("region", { name: "Featured tours" });
  await page.goto("/");
  await expect(banner.getByRole("heading", { name: "Bali" })).toBeVisible({ timeout: 10_000 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.waitForTimeout(8000);
  await expect(banner.getByRole("heading", { name: "Kashmir" })).toBeVisible();
});

test("Domestic and International are pages of their own", async ({ page, isMobile }) => {
  await page.goto("/");
  for (const [name, path, region] of [["Domestic", "/domestic", "Rajasthan"], ["International", "/international", "Europe"]] as const) {
    if (isMobile) await page.getByRole("button", { name: "Menu" }).click();
    const nav = isMobile ? page.getByRole("dialog") : page.getByRole("navigation", { name: "Main" });
    await nav.getByRole("link", { name: new RegExp(`^${name}`) }).click();
    await expect(page).toHaveURL(new RegExp(`${path}$`));
    await expect(page.getByRole("heading", { level: 1, name: `${name} tours` })).toBeVisible();
    if (!isMobile) await expect(nav.getByRole("link", { name })).toHaveAttribute("aria-current", "page");
    await page.getByRole("navigation", { name: "Regions" }).getByRole("link", { name: region }).click();
    await expect(page.getByRole("heading", { level: 2, name: region })).toBeInViewport();
  }
});

test("the home banner shows the newest offer, and its tours and button work", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByLabel("Where to?")).toHaveCount(0);
  const box = page.locator('section[aria-labelledby="latest-offer"]'), rows = box.getByRole("listitem");
  await expect(box.getByRole("heading", { level: 2 })).toBeVisible();
  expect(await rows.count()).toBeGreaterThan(0);
  const off = (await rows.allInnerTexts()).map((t) => Number(t.match(/(\d+)% off/)?.[1] ?? 0));
  expect(off).toEqual([...off].sort((a, b) => b - a));
  expect(await rows.evaluateAll((all) => all.filter((r) => r.getBoundingClientRect().right > r.closest("section")!.getBoundingClientRect().right).length), "cut off at the side").toBe(0);
  const tour = rows.first().getByRole("link"), to = (await tour.getAttribute("href"))!;
  await tour.click();
  await expect(page).toHaveURL(new RegExp(`${to}$`));
  await page.goBack();
  await box.getByRole("link", { name: /^See / }).click();
  await expect(page).toHaveURL(/\/offers(#.+)?$/);
  const id = decodeURIComponent(new URL(page.url()).hash.slice(1));
  if (id) await expect(page.locator(`[id="${id}"]`)).toBeInViewport();
});

test("the home page and Offers show the ten tours to a free one, and a running gift with its time left", async ({ page }) => {
  for (const path of ["/", "/offers"]) {
    await page.goto(path);
    await expect(page.getByRole("list", { name: "Ten tours to collect" }).getByRole("listitem")).toHaveCount(10);
    const gift = page.locator("[id^=gift-]");
    if (!(await gift.count())) continue; // Gifts come and go with the offers in the admin panel.
    await expect(gift.first()).toBeVisible();
    const days = page.getByText("days", { exact: true });
    if (await days.count()) await expect(days.first().locator("..")).toHaveText(/^\d+days$/);
  }
});

test("there is no tours page: searches show on Domestic and International", async ({ page }) => {
  await page.goto("/tours");
  await expect(page).toHaveURL(/\/domestic$/);
  await page.goto("/tours?q=bali");
  await expect(page).toHaveURL(/\/international\?q=bali#find$/);
  await expect(page.getByRole("status")).toHaveText(/^\d+ tours? abroad$/);
  await expect(page.getByRole("status")).toBeInViewport();
  await page.goto("/tours?q=Kashmir");
  await expect(page).toHaveURL(/\/domestic\?q=Kashmir#find$/);
  await expect(page.getByRole("searchbox", { name: "Place" })).toHaveValue("Kashmir");
  await page.locator("#main").getByRole("link", { name: "Kashmir", exact: true }).first().click();
  await expect(page.getByRole("heading", { level: 1, name: "Kashmir" })).toBeVisible();
  await page.goBack();
  await expect(page.getByRole("status")).toHaveText(/^\d+ tours in India$/);
  await page.getByRole("button", { name: "Clear search" }).click();
  await expect(page).toHaveURL(/\/domestic$/);
  await expect(page.getByRole("heading", { level: 2, name: "Rajasthan" })).toBeVisible();
});

test("no link on the site opens the old tours list", async ({ request }) => {
  for (const path of ["/", "/domestic", "/international", "/offers", "/hotels", "/gallery", "/about", "/branches"]) expect((await (await request.get(path)).text()).match(/href="\/tours(\?[^"]*)?"/g), path).toBeNull();
});

test("the footer waves move, but stay still with reduced motion", async ({ page }) => {
  await page.goto("/about");
  const footer = page.getByRole("contentinfo"), at = () => footer.locator(".shore-front").evaluate((e) => getComputedStyle(e).transform);
  await footer.scrollIntoViewIfNeeded();
  await expect(footer).toHaveAttribute("data-moving", "true");
  const first = await at();
  await expect.poll(at).not.toBe(first);
  await page.emulateMedia({ reducedMotion: "reduce" });
  expect(await at()).toBe("none");
  await expect(footer.getByRole("button")).toHaveCount(0);
});

test("traveller comments slide as cards, and Google reviews replace them when set up", async ({ page }) => {
  const say = page.getByRole("region", { name: "What travellers say" }), left = () => say.getByRole("list", { name: "Reviews" }).evaluate((e) => e.scrollLeft);
  await page.route("**/api/reviews", (r) => r.fulfill({ status: 204 }));
  await page.goto("/");
  await say.scrollIntoViewIfNeeded();
  await expect(say.getByRole("listitem")).toHaveCount(3);
  await expect(say.getByRole("button", { name: "Previous reviews" })).toBeDisabled();
  const cards = (await say.getByRole("list", { name: "Reviews" }).boundingBox())!, next = (await say.getByRole("button", { name: "Next reviews" }).boundingBox())!;
  expect(next.y).toBeGreaterThan(cards.y + cards.height); // The arrows sit below the comments, on the right.
  expect(page.viewportSize()!.width - (next.x + next.width)).toBeLessThan(120);
  await say.getByRole("button", { name: "Next reviews" }).click();
  await expect.poll(left).toBeGreaterThan(100);
  await expect(say.getByRole("button", { name: "Previous reviews" })).toBeEnabled();

  const reviews = Array.from({ length: 5 }, (_, i) => ({ id: `${i}`, author: `Test Person ${i + 1}`, profile: "https://www.google.com/maps", photo: null, rating: 5 - (i % 3), when: "a month ago", text: "Sample words for the automatic test. ".repeat(3 + i * 4), lang: "en", url: "https://www.google.com/maps", report: "https://www.google.com/maps" }));
  await page.unroute("**/api/reviews");
  await page.route("**/api/reviews", (r) => r.fulfill({ json: { rating: 4.6, count: 1234, all: "https://www.google.com/maps", write: "https://www.google.com/maps", reviews } }));
  for (const colorScheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
    await page.goto("/");
    await say.scrollIntoViewIfNeeded();
    await expect(say.getByRole("article")).toHaveCount(5);
    expect(await left()).toBe(0);
    await expect(say.getByText("1,234 ratings")).toBeVisible();
    await expect(say.getByRole("link", { name: /^Full review on/ })).toHaveCount(5);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0); // Cards off to the side do not widen the page.
    if (process.env.SHOTS) { await say.scrollIntoViewIfNeeded(); await say.screenshot({ path: `${process.env.SHOTS}/google-${colorScheme}-${page.viewportSize()!.width}.png` }); }
    expect((await new AxeBuilder({ page }).include("section[aria-labelledby=say]").analyze()).violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(" | ")}`)).toEqual([]);
  }
});

test("the mode follows the device until someone chooses, then stays", async ({ page }) => {
  const mode = page.locator("html");
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/about");
  await expect(mode).toHaveAttribute("data-theme", "dark");
  await page.emulateMedia({ colorScheme: "light" });
  await expect(mode).toHaveAttribute("data-theme", "light");
  await page.getByRole("button", { name: "Switch to dark mode" }).click();
  await expect(page.getByRole("button", { name: "Switch to light mode" })).toBeVisible();
  await page.goto("/hotels");
  await expect(mode).toHaveAttribute("data-theme", "dark");
});

test("the two main offices name who answers each number", async ({ page }) => {
  await page.goto("/branches");
  const office = (kind: string) => page.getByRole("listitem").filter({ hasText: kind }).getByRole("list").getByRole("listitem");
  await expect(office("Head office")).toHaveText(["+91 95471 42736(Mr. Gour)", "+91 81161 86261(Mr. Suresh)"]);
  await expect(office("Corporate office")).toHaveText(["+91 89674 01433(Mr. Sanu)", "+91 95471 42736(Mr. Gour)"]);
});

test("the menu lists every page in order", async ({ page, isMobile }) => {
  await page.goto("/about");
  if (isMobile) await page.getByRole("button", { name: "Menu" }).click();
  const links = (isMobile ? page.getByRole("dialog") : page.getByRole("banner")).getByRole("navigation", { name: "Main" }).getByRole("link");
  const names = ["Home", "About", "Domestic", "International", "Offers", "Hotels", "Gallery", "Branches"];
  await expect(links).toHaveText(names.map((n) => new RegExp(`^${n}`)));
});

test("the footer lists its pages in order", async ({ page }) => {
  await page.goto("/about");
  await expect(page.getByRole("navigation", { name: "Explore" }).getByRole("link")).toHaveText(["About", "Gallery", "Branches"]);
  await expect(page.getByRole("navigation", { name: "Plan your trip" }).getByRole("link")).toHaveText(["Domestic", "International", "Offers"]);
  await expect(page.getByRole("contentinfo").getByText("Dreamlytix")).toBeVisible();
  for (const [name, to] of [["WhatsApp", /wa\.me/], ["Facebook", /facebook\.com/], ["Instagram", /instagram\.com\/tripquickly24/], ["YouTube", /youtube\.com\/@Travelwith_tripquickly/]] as const) await expect(page.getByRole("contentinfo").getByRole("link", { name, exact: true })).toHaveAttribute("href", to);
  await page.getByRole("link", { name: "Back to top" }).click();
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
  await expect(page.getByRole("navigation", { name: "Help and policies" }).getByRole("link")).toHaveText(["Privacy Policy", "Terms & Conditions", "Payment and cancellation"]);
});

test("other pages do not download the home page's picture", async ({ page }) => {
  const pictures: string[] = [];
  page.on("request", (r) => { if (r.url().includes("/world/")) pictures.push(r.url()); });
  await page.goto("/about", { waitUntil: "networkidle" });
  expect(pictures).toEqual([]);
});

test("the header fits at every width", async ({ page, isMobile }) => {
  test.skip(isMobile);
  for (const width of [320, 360, 640, 768, 1024, 1100, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/about");
    expect([width, await page.evaluate(() => document.documentElement.scrollWidth)]).toEqual([width, width]);
    // Nothing in the header may overlap or be squeezed onto a second line.
    expect([width, await page.getByRole("banner").evaluate((h) => { const r = [...h.firstElementChild!.children].map((c) => c.getBoundingClientRect()).filter((b) => b.width); return h.getBoundingClientRect().height < 70 && r.every((b, i) => !i || b.left >= r[i - 1]!.right + 4) && [...h.querySelectorAll("li a")].every((a) => (a as HTMLElement).offsetHeight < 45); })]).toEqual([width, true]);
  }
});

test("phone menu opens, traps focus and closes", async ({ page, isMobile }) => {
  test.skip(!isMobile);
  await page.goto("/");
  await page.getByRole("button", { name: "Menu" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toBeHidden();
  await page.getByRole("button", { name: "Menu" }).click();
  await page.getByRole("dialog").getByRole("link", { name: "Hotels" }).click();
  await expect(page).toHaveURL(/hotels/);
  await expect(page.getByRole("dialog")).toBeHidden();
});

test("the branches map names every office", async ({ page }) => {
  await page.goto("/branches");
  const offices = await page.locator("#main h2").allTextContents();
  const labels = (await page.locator("svg text").allTextContents()).map((t) => t.split(",")[0]);
  expect(offices.length).toBeGreaterThan(0);
  expect(labels.sort()).toEqual(offices.map((o) => o.split(",")[0]).sort());
});

test("the gallery shows every photo at once, whole, with nothing to slide", async ({ page }) => {
  await page.goto("/gallery");
  const wall = page.locator(".photo-wall");
  const said = (await wall.locator(".wall-title span:last-child").allTextContents()).reduce((n, t) => n + parseInt(t), 0);
  await expect(wall.locator("img")).toHaveCount(said);
  await expect(wall.getByText("10 April, 2024")).toBeVisible();
  const hidden = await wall.locator("li").evaluateAll((all) => all.filter((li) => { const r = li.getBoundingClientRect(); return r.left < 0 || r.right > innerWidth + 1 || r.width < 90; }).length);
  expect(hidden).toBe(0);
  expect(await wall.evaluate((w) => [w, ...w.querySelectorAll("*")].filter((e) => /auto|scroll/.test(getComputedStyle(e).overflowX)).length)).toBe(0);
});

test("each hotel's price sits to the right of its name", async ({ page }) => {
  await page.goto("/hotels");
  const cards = await page.locator("#main li:has(h3)").all();
  expect(cards.length).toBeGreaterThan(0);
  for (const card of cards) {
    const name = (await card.locator("h3").boundingBox())!, price = (await card.locator("strong").boundingBox())!;
    expect(price.x).toBeGreaterThanOrEqual(name.x + name.width);
    expect(Math.abs(price.y - name.y)).toBeLessThan(8);
  }
});

test("banners carry no photo credit, and the credits stay linked from Terms", async ({ page }) => {
  for (const path of ["/domestic", "/international", "/offers", "/hotels", "/about", "/branches", "/terms"]) {
    await page.goto(path);
    await expect(page.locator(".night").first().getByText(/Photo:/)).toHaveCount(0);
  }
  await page.locator("#main").getByRole("link", { name: "photo credits" }).click();
  await expect(page).toHaveURL(/credits/);
});

test("the gallery plays the channel's videos, and loads the player only when asked", async ({ page }) => {
  await page.route(/youtube-nocookie\.com/, (r) => r.fulfill({ contentType: "text/html", body: "player" }));
  await page.goto("/gallery");
  const videos = page.locator("#videos");
  await expect(videos.getByRole("link", { name: "Visit our channel" })).toHaveAttribute("href", "https://www.youtube.com/@Travelwith_tripquickly");
  const list = videos.getByRole("list", { name: "Newest videos" }).getByRole("button");
  await expect(list).toHaveCount(6);
  await expect(videos.locator("iframe")).toHaveCount(0);
  await videos.getByRole("button", { name: /^Play:/ }).click();
  const first = await videos.locator("iframe").getAttribute("src");
  await list.nth(2).click();
  await expect(videos.locator("iframe")).not.toHaveAttribute("src", first!);
  await expect(list.nth(2)).toHaveAttribute("aria-current", "true");
});

test("the places in the home banner are never more than about a quarter of a screen apart", async ({ page }) => {
  await page.goto("/");
  const gaps = await page.locator("section[data-plane] [data-panel]").evaluateAll((all) => all.slice(1).map((e, i) => (e.getBoundingClientRect().top - all[i]!.getBoundingClientRect().bottom) / innerHeight));
  expect(gaps).toHaveLength(4);
  for (const g of gaps) { expect(g).toBeGreaterThan(0.15); expect(g).toBeLessThan(0.27); }
});

test("the flight path names the current stop, and shows every name when pointed at", async ({ page, isMobile }) => {
  test.skip(isMobile, "The path is for wide screens.");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const path = page.getByRole("navigation", { name: "Fly to" }), stop = (name: string) => path.getByRole("link", { name });
  await expect(stop("Start")).toHaveAttribute("aria-current", "true");
  await expect(stop("Hills").locator("> span").last()).toHaveCSS("opacity", "0");
  await stop("Beaches").click();
  await expect(stop("Beaches")).toHaveAttribute("aria-current", "true");
  await expect(stop("Hills").locator("> span").last()).toHaveCSS("opacity", "1");
});

test("offers are tickets, biggest discount first, and each opens its tour", async ({ page }) => {
  await page.goto("/offers");
  const tickets = page.locator("#main article"), offers = await page.locator("#main > section").evaluateAll((all) => all.map((o) => [...o.querySelectorAll(".ticket-stub strong")].map((x) => parseFloat(x.textContent!)))), saved = offers.flat();
  expect(saved.length).toBeGreaterThan(1);
  for (const list of offers) expect(list).toEqual([...list].sort((a, b) => b - a));
  await expect(page.locator(".tag")).toContainText(`${Math.max(...saved)}%`);
  expect(await tickets.evaluateAll((all) => all.filter((t) => t.scrollWidth > t.clientWidth + 1).length)).toBe(0);
  const link = tickets.first().getByRole("link"), href = await link.getAttribute("href");
  const stub = tickets.first().locator(".ticket-stub");
  await stub.scrollIntoViewIfNeeded();
  const at = (await stub.boundingBox())!;
  await page.mouse.click(at.x + at.width / 2, at.y + 20); // The link covers the whole ticket, so press where the stub is.
  await expect(page).toHaveURL(new RegExp(`${href}$`));
});

test("the kinds of trip on About share one line on a computer", async ({ page, isMobile }) => {
  test.skip(isMobile, "They wrap on a phone.");
  await page.goto("/about");
  for (const width of [1280, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    const tops = await page.locator('section[aria-labelledby="kinds"] li').evaluateAll((all) => all.map((li) => Math.round(li.getBoundingClientRect().top)));
    expect(tops.length).toBeGreaterThan(5);
    expect(new Set(tops).size, `at ${width}px`).toBe(1);
  }
});

test("the About timeline climbs from 2022 at the bottom to 2026 at the top, with events on both sides of the path on a computer", async ({ page, isMobile }) => {
  await page.goto("/about");
  await expect(page.getByText("Since 2017", { exact: true })).toBeVisible();
  await expect(page.locator(".timeline h3")).toHaveText(["2026", "2025", "2024", "2023", "2022"]);
  const events = await page.locator(".timeline-event").evaluateAll((all) => all.map((e) => { const r = e.getBoundingClientRect(); return { top: r.top, left: r.left < innerWidth / 2 - 100, out: r.right > innerWidth || e.scrollWidth > e.clientWidth + 12 }; }));
  expect(events).toHaveLength(12);
  await expect(page.locator(".timeline-event").first()).toContainText("November");
  await expect(page.locator(".timeline-event").last()).toContainText("21 March");
  expect(events.map((e) => e.top)).toEqual(events.map((e) => e.top).sort((a, b) => a - b));
  expect(events.filter((e) => e.out)).toEqual([]);
  expect(events.filter((e) => e.left).length).toBe(isMobile ? 12 : 6);
  for (const width of isMobile ? [320, 412] : [768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    const cards = await page.locator(".timeline-event > div").evaluateAll((all) => all.map((e) => { const r = e.getBoundingClientRect(); return [r.left, r.right, r.top, r.bottom] as const; }));
    const touching = cards.filter((a, i) => cards.some((b, j) => j > i && a[0] < b[1] && b[0] < a[1] && a[2] < b[3] && b[2] < a[3]));
    expect(touching, `${width}px`).toEqual([]);
    const spilling = await page.locator(".timeline-event > div").evaluateAll((all) => all.filter((e) => e.scrollWidth > e.clientWidth || e.getBoundingClientRect().right > innerWidth).length);
    expect(spilling, `${width}px`).toBe(0);
  }
});

test("every place, A to Z runs in four columns on a computer, one line each", async ({ page, isMobile }) => {
  test.skip(isMobile, "One column on a phone.");
  for (const path of ["/domestic", "/international"]) {
    await page.goto(path);
    for (const width of [1280, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      const rows = await page.locator('section[aria-labelledby="places"] li').evaluateAll((all) => all.map((li) => { const r = li.getBoundingClientRect(); return { left: Math.round(r.left), tall: r.height > 60 }; }));
      expect(new Set(rows.map((r) => r.left)).size, `${path} at ${width}px`).toBe(4);
      expect(rows.filter((r) => r.tall), `${path} at ${width}px`).toEqual([]);
    }
  }
});

test("Login offers user login and staff login, and each opens a popup", async ({ page, isMobile }) => {
  await page.goto("/about");
  const open = page.getByRole("banner").getByRole("button", { name: isMobile ? "Menu" : "Login", exact: true });
  const options = isMobile ? page.getByRole("dialog", { name: "Menu" }) : page.locator("#login-options"), popup = page.getByRole("dialog", { name: "Staff login" });
  await open.click();
  await expect(options.getByText(/Register|Agent/)).toHaveCount(0);
  if (!isMobile) expect((await new AxeBuilder({ page }).include("#login-options").analyze()).violations).toEqual([]);
  await options.getByRole("button", { name: /Staff login/ }).click();
  await expect(options).toBeHidden();
  await expect(popup.getByLabel("Email")).toBeFocused();
  await expect(popup.getByLabel("Mobile number")).toHaveCount(0);
  await expect(page).toHaveURL(/\/about$/);
  expect((await new AxeBuilder({ page }).include("dialog[open]").withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze()).violations.map((v) => v.id)).toEqual([]);
  await popup.getByRole("button", { name: "Log in", exact: true }).click();
  await expect(popup.getByText("Enter your email.")).toBeVisible();
  await expect(popup.getByText("Enter your password.")).toBeVisible();
  const secret = popup.getByLabel("Password", { exact: true });
  await popup.getByLabel("Email").fill("typed");
  await secret.fill("typed too");
  await expect(secret).toHaveAttribute("type", "password");
  await popup.getByRole("button", { name: "Show password" }).click();
  await expect(secret).toHaveAttribute("type", "text");
  await page.keyboard.press("Escape");
  await expect(popup).toBeHidden();
  await expect(open).toBeFocused();
  await open.click();
  await options.getByRole("button", { name: /Staff login/ }).click();
  await expect(popup.getByLabel("Email")).toHaveValue("");
  await expect(secret).toHaveValue("");
  await expect(secret).toHaveAttribute("type", "password");
  await page.mouse.click(5, 5);
  await expect(popup).toBeHidden();
  await open.click();
  await options.getByRole("button", { name: /User login/ }).click();
  await expect(options).toBeHidden();
  const user = page.getByRole("dialog", { name: "User login" });
  await expect(user.getByLabel("Mobile number")).toBeFocused();
  expect((await new AxeBuilder({ page }).include("dialog[open]").withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze()).violations.map((v) => v.id)).toEqual([]);
  await expect(page).toHaveURL(/\/about$/);
  await user.getByRole("button", { name: "Close" }).click();
  await expect(open).toBeFocused();
  if (isMobile) return;
  await open.click();
  await page.keyboard.press("Escape");
  await expect(options).toBeHidden();
  await expect(open).toBeFocused();
});

test("pages that need a login open the popup on a page anyone can see", async ({ page }) => {
  for (const [from, to, name] of [["/login", "/", "User login"], ["/account", "/", "User login"], ["/register", "/", "User login"], ["/tours/kashmir-10d/book", "/tours/kashmir-10d", "User login"]] as const) {
    await page.goto(from);
    await expect(page.getByRole("dialog", { name }), from).toBeVisible();
    await expect.poll(() => { const u = new URL(page.url()); return u.pathname + u.search; }, from).toBe(to);
  }
  await page.keyboard.press("Escape"); // Then the button on the tour opens it again.
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.getByRole("link", { name: "Book this tour" }).last().click();
  await expect(page.getByRole("dialog", { name: "User login" }).getByText("Log in to book this tour.")).toBeVisible();
  await page.setViewportSize({ width: 320, height: 480 });
  expect(await page.getByRole("dialog").evaluate((d) => { const r = d.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight && d.scrollWidth <= d.clientWidth; })).toBe(true);
});

test("the admin address gives strangers no login page", async ({ page }) => {
  for (const path of ["/admin", "/admin/login", "/admin/tours", "/partner-login"]) { await page.goto(path); expect(new URL(page.url()).pathname, path).toBe("/"); await expect(page.getByRole("dialog")).toHaveCount(0); }
});

test("a footer link opens the next page at its top, and Back returns to where you were", async ({ page }) => {
  const y = () => page.evaluate(() => Math.round(scrollY));
  for (const to of ["/gallery", "/branches", "/domestic", "/terms"]) {
    await page.goto("/about");
    await page.evaluate(() => scrollTo({ top: document.body.scrollHeight, behavior: "instant" }));
    const link = page.locator(`footer a[href="${to}"]`).first();
    await link.scrollIntoViewIfNeeded();
    const before = await y();
    expect(before).toBeGreaterThan(1000);
    await link.click();
    await expect(page).toHaveURL(new RegExp(`${to}$`));
    await expect.poll(y, { message: to }).toBe(0);
    await page.waitForTimeout(300);
    expect(await y(), `${to} stays at the top`).toBe(0);
    await page.goBack();
    await expect(page).toHaveURL(/\/about$/);
    await expect.poll(async () => Math.abs((await y()) - before), { message: `back from ${to}` }).toBeLessThan(200);
  }
});

test("the home page carries the director's message, with his photo and links", async ({ page }) => {
  await page.goto("/");
  const message = page.getByRole("region", { name: "Director’s message" });
  await message.scrollIntoViewIfNeeded();
  await expect(message.getByText("Supriyo Das", { exact: true })).toBeVisible();
  await expect.poll(() => message.getByRole("img", { name: "Supriyo Das" }).evaluate((i: HTMLImageElement) => i.naturalWidth)).toBeGreaterThan(0);
  await expect(message.getByRole("link")).toHaveCount(3);
});

test("a tour without dates shows no empty Departures box, and can still be booked", async ({ page }) => {
  await page.goto("/tours/kashmir-10d");
  await expect(page.getByText("not confirmed yet")).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Book this tour" }).first()).toBeVisible();
});

test("the About chart shows the leaders and every branch", async ({ page }) => {
  await page.goto("/branches");
  const offices = await page.locator("#main h2").count();
  await page.goto("/about");
  const chart = page.getByRole("region", { name: "Who runs Trip Quickly" });
  await expect(chart.getByRole("heading", { name: "Supriyo Das" })).toBeVisible();
  await expect(chart.locator(".chart-leaders > li")).toHaveCount(3);
  await expect(chart.locator(".chart-branches > li")).toHaveCount(offices);
});
