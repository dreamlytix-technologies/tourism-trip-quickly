import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { randomInt } from "node:crypto";
import { Client } from "pg";
import { CLEAN, codeFor, enter, madeUp, mailOf, newAdmin, openStaff, staffIn } from "./mobile";

// These change the database and tidy up after themselves. Best run against a copy: see playwright.config.ts.
test.describe.configure({ mode: "serial" });
if (!process.env.DATABASE_URL) process.loadEnvFile(".env");
const run = Date.now().toString(36), ANN = madeUp(), BOSS = madeUp(), NAME = `Zz Traveller ${run}`;
const db = new Client({ connectionString: process.env.DATABASE_URL });
const ip = { "x-real-ip": `10.${randomInt(255)}.${randomInt(255)}.${randomInt(255)}` };
let page: Page, day = "", number = "";
const clean = async (p: Page) => {
  expect((await new AxeBuilder({ page: p }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]!.target}`)).toEqual([]);
  for (const width of [320, 390, 768, 1024, 1280]) { await p.setViewportSize({ width, height: 800 }); await expect.poll(() => p.evaluate(() => document.documentElement.scrollWidth), `${p.url()} at ${width}`).toBeLessThanOrEqual(width); }
};
test.beforeAll(async ({ browser }) => { await db.connect(); page = await (await browser.newContext({ extraHTTPHeaders: ip, reducedMotion: "reduce" })).newPage(); day = new Date(Date.now() + 60 * 86_400_000).toISOString().slice(0, 10); });
test.afterAll(async () => {
  for (const q of CLEAN) await db.query(q, [[ANN, BOSS].map((n) => `91${n}`)]);
  await db.end();
});

test("a new traveller logs in with a code on the way to booking, and the booking is sent", async () => {
  await page.goto("/tours/kashmir-10d");
  await page.getByRole("link", { name: "Book this tour" }).first().click();
  await expect(page).toHaveURL(/\/tours\/kashmir-10d$/); // A popup over the tour, not a page.
  const pop = page.getByRole("dialog");
  await pop.getByLabel("Mobile number").fill("12345");
  await pop.getByRole("button", { name: "Send code" }).click();
  await expect(pop.getByText("Enter a 10-digit mobile number")).toBeVisible();
  const code = await codeFor(page, ANN);
  expect((await new AxeBuilder({ page }).include("dialog[open]").withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze()).violations.map((v) => v.id)).toEqual([]);
  await expect(pop.getByRole("button", { name: /Send again in/ })).toBeDisabled();
  await enter(page, code === "000000" ? "000001" : "000000");
  await expect(pop.getByText("This code is wrong.")).toBeVisible();
  await enter(page, code);
  await expect(page.getByRole("dialog", { name: "Welcome to Trip Quickly" })).toBeVisible();
  await pop.getByRole("button", { name: "Continue" }).click();
  await expect(pop.getByText("Enter your name.")).toBeVisible();
  await pop.getByLabel("Your name").fill(NAME);
  await pop.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Book Kashmir" })).toBeVisible();
  await clean(page);

  await page.getByRole("button", { name: "Send booking" }).click();
  await expect(page.getByText("Choose a date.")).toBeVisible();
  await expect(page.locator("form p").getByText("Choose a branch.")).toBeVisible();
  await page.getByLabel("Nearest branch").selectOption("Howrah");
  await expect(page.getByLabel("Your name")).toHaveValue(NAME);
  await page.getByLabel("When do you want to start?").fill(day);
  await page.getByLabel("Travellers").fill("3");
  await expect(page.getByText("3 travellers, ₹14,990 each")).toBeVisible();
  await expect(page.getByText("₹44,970")).toBeVisible();
  await expect(page.getByLabel("Phone number")).toHaveValue(`+91${ANN}`);
  await page.getByLabel("Phone number").fill("98765 43210");
  await page.getByLabel("Anything we should know?").fill("One child, 7");
  await page.getByRole("button", { name: "Send booking" }).dblclick();
  await expect(page.getByText("Booking sent")).toBeVisible();
  number = /TQ\d+/.exec(await page.getByText("Your booking number is").innerText())![0];
  await expect(page.getByText("Waiting for us to confirm")).toBeVisible();
  await page.getByText("Route, payments and what is included").click();
  await expect(page.getByText("When we confirm")).toBeVisible();
  await expect(page.getByText("One child, 7")).toBeVisible();
  await clean(page);
  const { rows } = await db.query(`select travellers, price_paise, phone, status, depart_on::text d from booking where name = $1`, [NAME]);
  expect(rows).toEqual([{ travellers: 3, price_paise: 1499000, phone: "9876543210", status: "requested", d: day }]);
});

test("the menu shows My bookings, and logging out and in works", async () => {
  const menu = page.locator("#login-options"), openMenu = () => page.getByRole("button", { name: "Login", exact: true }).click();
  await page.goto("/about");
  await openMenu();
  await expect(menu.getByRole("button", { name: /Staff login/ })).toHaveCount(0);
  await clean(page);
  await menu.getByRole("button", { name: /Log out/ }).click();
  await expect.poll(() => new URL(page.url()).pathname).toBe("/");
  await openMenu();
  await expect(menu.getByRole("button", { name: /Staff login/ })).toBeVisible();
  await menu.getByRole("button", { name: /User login/ }).click();
  await enter(page, await codeFor(page, ANN));
  await expect(page.getByRole("heading", { level: 1, name: "My bookings" })).toBeVisible();
  await openMenu();
  await menu.getByRole("link", { name: "My bookings" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "My bookings" })).toBeVisible();
  await page.getByRole("main").getByRole("button", { name: "Log out" }).click();
  await expect(page.getByRole("button", { name: "Log out" })).toHaveCount(0);
  await page.goto("/account");
  await expect(page.getByRole("dialog", { name: "User login" })).toBeVisible();
  const code = await codeFor(page, ANN);
  for (let i = 0; i < 3; i++) { await enter(page, code === "000000" ? "000001" : "000000"); await expect(page.getByRole("dialog").getByRole("button", { name: "Log in", exact: true })).toBeEnabled(); await expect(page.getByText("This code is wrong.")).toBeVisible(); }
  const box = page.getByRole("dialog").getByLabel("6-digit code");
  await expect(box).toHaveValue(""); // Cleared for the next try, and ready to type in.
  await expect(box).toBeFocused();
  await box.pressSequentially("12a3");
  await expect(box).toHaveValue("123");
  await box.press("Home");
  await box.press("Backspace"); // Always from the end, as the boxes show.
  await expect(box).toHaveValue("12");
  await enter(page, code); // Right, but after three wrong tries this code is dead.
  await expect(page.getByText("Send a new code.")).toBeVisible();
  await page.getByRole("button", { name: "Change number" }).click();
  await enter(page, await codeFor(page, ANN));
  await expect(page.getByText(number)).toBeVisible();
});

test("a traveller's number does not open the admin panel", async ({ browser }) => {
  for (const path of ["/admin", "/admin/bookings"]) { await page.goto(path); await expect.poll(() => new URL(page.url()).pathname).toBe("/"); }
  const other = await (await browser.newContext({ extraHTTPHeaders: ip })).newPage();
  await openStaff(other);
  const { rows } = await db.query(`select email from "user" where phone_number = $1`, [`91${ANN}`]);
  await staffIn(other, rows[0].email, "a-long-password");
  await expect(other.getByText("The email or password is wrong")).toBeVisible();
  await other.context().close();
});

test("staff confirm the booking and the traveller sees it", async ({ browser }) => {
  const password = newAdmin(BOSS);
  const admin = await (await browser.newContext({ reducedMotion: "reduce" })).newPage();
  await openStaff(admin);
  await staffIn(admin, mailOf(BOSS), password);
  await admin.getByRole("link", { name: /^Bookings/ }).click();
  const card = admin.getByRole("row").filter({ hasText: number }).last();
  await expect(admin.getByRole("columnheader")).toHaveText(["Booking & branch", "Traveller", "Tour", "Date & price", "Message", "Office Staff note and next step"]);
  await expect(card.getByRole("cell").first()).toHaveText(/(am|pm)Howrah$/);
  await expect(card.getByText("Asked for")).toHaveCount(0);
  for (const text of ["₹44,970", "₹14,990 each"]) await expect(card.getByText(text, { exact: true })).toBeVisible();
  await expect(card.getByText("One child, 7")).toBeVisible();
  await clean(admin);
  await admin.setViewportSize({ width: 1280, height: 800 });
  const next = card.getByRole("cell").last().getByRole("button"), note = card.getByLabel("Office Staff note");
  const status = () => expect.poll(async () => (await db.query(`select status from booking where name = $1`, [NAME])).rows[0].status);
  const open = async (list: string) => { const tab = admin.getByRole("navigation", { name: "Booking lists" }).getByRole("link", { name: list }); await tab.click(); await expect(tab).toHaveAttribute("aria-current", "page"); /* The old list can hold the same row. */ await expect(card).toHaveCount(1); };
  await expect(card.getByRole("combobox")).toHaveCount(0);
  await expect(card.getByRole("link", { name: /WhatsApp|Email/ })).toHaveCount(0);
  await expect(admin.getByRole("searchbox")).toHaveCount(0);
  await expect(next).toHaveText([/^Save/, /^Confirm/, /^Cancel booking/]);
  await note.fill("secret note");
  await next.nth(0).click();
  await expect(card.getByText("Saved.", { exact: true })).toBeVisible(); // Still waiting.
  await status().toBe("requested");
  await next.nth(2).click();
  await status().toBe("cancelled");
  await open("Cancelled");
  await expect(next).toHaveText([/^Save/, /^Reopen/]);
  await next.nth(1).click();
  await status().toBe("requested");
  await open("To confirm");
  await expect(note).toHaveValue("secret note");
  await next.nth(1).click();
  await status().toBe("confirmed");
  await open("Confirmed");
  await expect(next).toHaveText([/^Save/, /^Cancel booking/]);
  await admin.context().close();

  await page.goto("/account");
  await expect(page.getByText("Confirmed", { exact: true })).toBeVisible();
  await expect(page.getByText("secret note")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Cancel booking" })).toHaveCount(0);
});

test("a traveller cancels a request they have just sent", async () => {
  await page.goto("/tours/darjeeling-3d/book");
  await expect(page.getByText("We will tell you the price for 2 people")).toBeVisible();
  await page.getByLabel("Travellers").fill("6");
  await expect(page.getByText("₹5,690 each")).toBeVisible();
  await page.getByLabel("When do you want to start?").fill(day);
  await expect(page.getByLabel("Phone number")).toHaveValue("9876543210");
  await page.getByLabel("Nearest branch").selectOption("Howrah");
  await page.getByRole("button", { name: "Send booking" }).click();
  await expect(page.getByText("Booking sent")).toBeVisible();
  page.once("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "Cancel booking" }).click();
  await expect(page.getByText("Cancelled", { exact: true })).toBeVisible();
  await expect(page.getByText("Booking sent")).toHaveCount(0);
});
