import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Browser, type Page } from "@playwright/test";
import { rm } from "node:fs/promises";
import { Client } from "pg";
import sharp from "sharp";
import { CLEAN, codeFor, enter, madeUp, mailOf, newAdmin, openStaff, staffIn } from "./mobile";

// These change the database, so they run in order, after the public tests (see playwright.config.ts), and tidy up after themselves.
test.describe.configure({ mode: "serial" });
if (!process.env.DATABASE_URL) process.loadEnvFile(".env");
const run = Date.now().toString(36), PHONE = { admin: madeUp(), staff: madeUp(), nobody: madeUp(), traveller: madeUp() }, FIRST = "a-first-password", TITLE = `Zz Test ${run}`;
const db = new Client({ connectionString: process.env.DATABASE_URL });
let admin: Page, staff: Page, password = "", tourUrl = "", publicUrl = "";

const signIn = async (browser: Browser, number: string, secret: string) => {
  const page = await (await browser.newContext()).newPage();
  await openStaff(page);
  await staffIn(page, mailOf(number), secret);
  return page;
};
const section = (p: Page, name: string) => p.getByRole("region", { name, exact: true });

test.beforeAll(async ({ browser }) => {
  await db.connect();
  password = newAdmin(PHONE.admin);
  admin = await signIn(browser, PHONE.admin, password);
  await expect(admin.getByRole("heading", { name: "Enquiries" })).toBeVisible();
  await expect(admin.getByRole("button", { name: "Ask Tuki" })).toHaveCount(0);
});

test("someone signed in goes straight in from Staff login, and the panel stays light", async ({ browser }) => {
  const page = await (await browser.newContext({ colorScheme: "dark", storageState: await admin.context().storageState() })).newPage(), mode = () => page.evaluate(() => document.documentElement.dataset.theme);
  await page.goto("/about");
  expect(await mode()).toBe("dark");
  await page.getByRole("button", { name: "Login", exact: true }).click();
  await page.getByRole("button", { name: /Staff login/ }).click();
  await expect(page.getByRole("heading", { name: "Enquiries" })).toBeVisible();
  await expect.poll(mode).toBe("light");
  await page.setViewportSize({ width: 375, height: 800 }); // On a phone, Sign out is in the details popup.
  await page.getByRole("button", { name: "Your details" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Sign out" }).click();
  await page.setViewportSize({ width: 1280, height: 720 });
  await expect(page.getByRole("button", { name: "Login", exact: true })).toBeVisible();
  await expect.poll(mode).toBe("dark");
  await page.goto("/admin/tours");
  await expect.poll(() => new URL(page.url()).pathname).toBe("/");
  await page.context().close();
  admin = await signIn(browser, PHONE.admin, password); // That was the same login, so it is over.
  await expect(admin.getByRole("heading", { name: "Enquiries" })).toBeVisible();
});
test.afterAll(async () => {
  const { rows } = await db.query(`delete from tour where title like $1 returning image`, [`Zz Test ${run}%`]);
  for (const { image } of rows) if (image?.startsWith("/uploads/")) await rm(`.${image}`, { force: true });
  await db.query(`delete from winner where offer_title like $1 or name like $1`, [`Zz Test ${run}%`]);
  await db.query(`delete from offer where title like $1`, [`Zz Test ${run}%`]);
  await db.query(`delete from booking where name like $1`, [`Zz Test ${run}%`]);
  await db.query(`delete from branch where name like $1`, [`Zz Test ${run}%`]);
  await db.query(`delete from enquiry where name like $1`, [`Zz Test ${run}%`]);
  for (const q of CLEAN) await db.query(q, [Object.values(PHONE).map((n) => `91${n}`)]);
  await db.end();
});

test("strangers get nowhere", async ({ page, request }) => {
  for (const path of ["/admin", "/admin/tours", "/admin/tours/1", "/admin/staff", "/admin/log", "/admin/hotels/new"]) { await page.goto(path); await expect.poll(() => new URL(page.url()).pathname).toBe("/"); }
  expect((await request.post("/admin/upload", { data: "x", headers: { origin: process.env.TEST_URL ?? "http://localhost:3100" } })).status()).toBe(401);
  expect((await request.post("/admin/upload", { data: "x", headers: { origin: "https://evil.example" } })).status()).toBe(403);
  expect((await request.post("/api/auth/sign-up/email", { data: {} })).status()).toBe(404);
  await openStaff(page);
  for (const text of ["wrong", "wrong", "wrong", "wrong", "wrong", "Too many tries"]) { await staffIn(page, mailOf(PHONE.nobody), "not-the-password"); await expect(page.getByRole("dialog").getByRole("button", { name: "Log in", exact: true })).toBeEnabled(); await expect(page.getByRole("dialog").getByText(text)).toBeVisible(); }
});

test("a code never opens the admin panel, even for someone on the staff list", async ({ page }) => {
  await page.goto("/login");
  await enter(page, await codeFor(page, PHONE.admin));
  await expect(page.getByRole("dialog").getByText("This number belongs to our team.")).toBeVisible();
  expect((await page.context().cookies()).filter((c) => /session|tq_in/.test(c.name))).toEqual([]);
  await page.goto("/admin");
  await expect.poll(() => new URL(page.url()).pathname).toBe("/");
});

test("a traveller who joins the team keeps the account but needs the password", async ({ browser }) => {
  const page = await (await browser.newContext()).newPage();
  await page.goto("/login");
  await enter(page, await codeFor(page, PHONE.traveller));
  await page.getByRole("dialog").getByLabel("Your name").fill("Test Joiner");
  await page.getByRole("dialog").getByRole("button", { name: "Continue" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "My bookings" })).toBeVisible();
  const id = async () => (await db.query(`select id from "user" where phone_number = $1`, [`91${PHONE.traveller}`])).rows.map((r) => r.id), before = await id();
  await admin.goto("/admin/staff");
  await admin.getByRole("button", { name: "Add a person" }).click();
  const add = admin.getByRole("dialog", { name: "Add a person" });
  await add.getByLabel("Name").fill("Test Joiner");
  await add.getByLabel("Mobile number").fill(PHONE.traveller);
  await add.getByLabel("Email").fill(mailOf(PHONE.traveller));
  await add.getByLabel("First password").fill(FIRST);
  await add.getByLabel("Role").selectOption("admin");
  await add.getByRole("button", { name: "Add person" }).click();
  await expect(add.getByText("Choose a branch.")).toBeVisible(); // Admins need one too.
  await add.getByLabel("Branch").selectOption({ label: "Howrah" });
  await add.getByRole("button", { name: "Add person" }).click();
  await expect(add.getByText("can now use Staff login")).toBeVisible();
  expect(await id()).toEqual(before);
  await page.goto("/admin"); // The login from before, which only needed a code, is over.
  await expect.poll(() => new URL(page.url()).pathname).toBe("/");
  await expect((await signIn(browser, PHONE.traveller, FIRST)).getByRole("heading", { name: "Enquiries" })).toBeVisible();
  await page.context().close();
});

test("people change their own password, and an admin can set a new email and password", async ({ browser }) => {
  const other = await signIn(browser, PHONE.traveller, FIRST);
  await expect(other.getByRole("heading", { name: "Enquiries" })).toBeVisible();
  const me = await signIn(browser, PHONE.traveller, FIRST), box = me.getByRole("dialog");
  await me.getByRole("button", { name: "Your details" }).click();
  await box.getByText("Change your password").click();
  const change = async (current: string, next: string, again = next) => { await box.getByLabel("Current password", { exact: true }).fill(current); await box.getByLabel(/^New password \(/).fill(next); await box.getByLabel("New password again", { exact: true }).fill(again); await box.getByRole("button", { name: "Change password" }).click(); };
  await change("not-my-password", "my-own-password");
  await expect(box.getByText("This is not your current password.")).toBeVisible();
  await change(FIRST, "my-own-password", "something-else");
  await expect(box.getByText("The two new passwords are different.")).toBeVisible();
  expect((await new AxeBuilder({ page: me }).include("dialog[open]").withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze()).violations.map((v) => v.id)).toEqual([]);
  await change(FIRST, "my-own-password");
  await expect(box.getByText("Password changed.")).toBeVisible();
  await me.goto("/admin/bookings"); // Still signed in here, and nowhere else.
  await expect(me).toHaveURL(/\/admin\/bookings$/);
  await other.goto("/admin/bookings");
  await expect.poll(() => new URL(other.url()).pathname).toBe("/");
  await expect((await signIn(browser, PHONE.traveller, FIRST)).getByText("The email or password is wrong")).toBeVisible();

  await admin.goto("/admin/staff");
  const card = admin.getByRole("row").filter({ hasText: "Test Joiner" });
  await card.getByText("Update Test Joiner").click();
  await card.getByLabel("Email").fill(mailOf(PHONE.admin));
  await card.getByRole("button", { name: "Update login" }).click();
  await expect(card.getByText("This email already has another account.")).toBeVisible();
  await card.getByLabel("Email").fill(mailOf(PHONE.traveller).replace("@", ".new@"));
  await card.getByLabel("New password").fill("set-by-an-admin");
  await card.getByRole("button", { name: "Update login" }).click();
  await expect(card.getByText("Login updated.")).toBeVisible();
  await me.goto("/admin");
  await expect.poll(() => new URL(me.url()).pathname).toBe("/");
  await openStaff(me);
  await staffIn(me, mailOf(PHONE.traveller).replace("@", ".new@"), "set-by-an-admin");
  await expect(me.getByRole("heading", { name: "Enquiries" })).toBeVisible();
  await me.context().close();
});

test("an admin adds a staff member, who sees only enquiries, bookings, tours and winners", async ({ browser }) => {
  await admin.goto("/admin/staff");
  await admin.getByRole("button", { name: "Add a person" }).click();
  const add = admin.getByRole("dialog", { name: "Add a person" });
  await add.getByLabel("Name").fill("Test Staff");
  await add.getByRole("button", { name: "Add person" }).click();
  for (const text of ["Enter a mobile number.", "Enter an email.", "Choose a branch."]) await expect(add.getByText(text)).toBeVisible();
  await add.getByLabel("Mobile number").fill("12345");
  await add.getByRole("button", { name: "Add person" }).click();
  await expect(add.getByText("Enter a 10-digit mobile number")).toBeVisible();
  await expect(add.getByText("Enter an email.")).toBeVisible();
  await expect(add.getByText("Enter a password.")).toBeVisible();
  await add.getByLabel("Mobile number").fill(PHONE.admin);
  await add.getByLabel("Email").fill(mailOf(PHONE.staff).toUpperCase());
  await add.getByLabel("First password").fill("short");
  await add.getByRole("button", { name: "Add person" }).click();
  await expect(add.getByText("Use 10 characters or more.")).toBeVisible();
  await add.getByLabel("First password").fill(FIRST);
  await add.getByLabel("Branch").selectOption({ label: "Howrah" });
  await add.getByRole("button", { name: "Add person" }).click();
  await expect(add.getByText("already belongs to someone on the office staff list")).toBeVisible();
  await expect(add.getByLabel("Name")).toHaveValue("Test Staff");
  await add.getByLabel("Mobile number").fill(`+91 ${PHONE.staff}`);
  await add.getByLabel("Email").fill(mailOf(PHONE.admin));
  await add.getByRole("button", { name: "Add person" }).click();
  await expect(add.getByText("This email already belongs to someone on the office staff list")).toBeVisible();
  await add.getByLabel("Email").fill(mailOf(PHONE.staff).toUpperCase());
  await add.getByRole("button", { name: "Add person" }).click();
  await expect(add.getByText("can now use Staff login")).toBeVisible();
  staff = await signIn(browser, PHONE.staff, FIRST);
  await expect(staff.getByRole("link", { name: "Tours", exact: true })).toBeVisible();
  await expect(staff.getByRole("navigation", { name: "Admin" }).getByRole("link")).toHaveText([/^Enquiries/, /^Bookings/, /^Tours/, /^Winners/]);
  for (const path of ["/admin/staff", "/admin/log", "/admin/tours/new", "/admin/tours/1", "/admin/hotels", "/admin/hotels/1", "/admin/branches/new"]) { await staff.goto(path); await expect(staff).toHaveURL(/\/admin$/); }
});

test("an admin prepares and prices a tour, and it goes on the site", async ({ page }) => {
  await admin.goto("/admin/tours");
  await admin.getByRole("button", { name: "Add a tour" }).click();
  await admin.getByLabel("Title").fill(TITLE);
  await admin.getByLabel("Days").fill("3");
  await admin.getByLabel("Nights").fill("9");
  await admin.getByRole("button", { name: "Add tour" }).click();
  await expect(admin.getByText("Nights cannot be more than days.")).toBeVisible();
  await admin.getByLabel("Nights").fill("2");
  await admin.getByRole("button", { name: "Add tour" }).click();
  await expect(admin).toHaveURL(/\/admin\/tours\/\d+$/);
  tourUrl = new URL(admin.url()).pathname;
  await expect(admin.getByRole("button", { name: "Put on the site" })).toBeDisabled();

  const details = section(admin, "Details");
  await details.getByLabel("Stops").fill("Srinagar\nGulmarg");
  await details.getByLabel("Day 1", { exact: true }).fill("Arrive in Srinagar");
  await details.getByRole("button", { name: "Add day 2" }).click();
  await details.getByLabel("Day 2", { exact: true }).fill("Gulmarg");
  await details.getByLabel("Honeymoon").check();
  const photo = await sharp({ create: { width: 3000, height: 2000, channels: 3, background: "#4488cc" } }).jpeg().toBuffer();
  await details.locator('input[type="file"]').setInputFiles({ name: "p.jpg", mimeType: "image/jpeg", buffer: photo });
  await expect(details.getByAltText("Photo 1")).toBeVisible();
  await details.locator('input[type="file"]').setInputFiles({ name: "bad.jpg", mimeType: "image/jpeg", buffer: Buffer.from("not a photo") });
  await expect(details.getByText("bad.jpg: This file could not be read")).toBeVisible();
  await details.getByRole("button", { name: "Save details" }).click();
  await expect(details.getByText("Saved. The website is up to date.")).toBeVisible();

  await admin.goto(tourUrl);
  const price = section(admin, "Price per person");
  await price.getByLabel("Usual price").fill("12,000");
  await price.getByLabel("Selling price").fill("₹ 9,990");
  await price.getByRole("button", { name: "Save prices" }).click();
  await expect(price.getByText("Saved.")).toBeVisible();
  await admin.getByRole("button", { name: "Put on the site" }).click();
  await expect(admin.getByText("now on the site")).toBeVisible();

  publicUrl = (await admin.getByRole("link", { name: "See it on the website" }).getAttribute("href"))!;
  await page.goto(publicUrl);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(TITLE);
  await expect(page.getByText("₹9,990").first()).toBeVisible();
  expect(await page.locator("main img").first().evaluate(async (i: HTMLImageElement) => { await i.decode(); return i.naturalWidth > 0; })).toBe(true);
  await page.goto(`/tours?q=${encodeURIComponent(run)}`);
  await expect(page.getByRole("heading", { name: TITLE })).toBeVisible();
});

test("a new date and a new price show at once", async ({ page }) => {
  const dates = section(admin, "Departures");
  await dates.getByLabel("Date").fill("2031-03-09");
  await dates.getByLabel("Own price").fill("11000");
  await dates.getByRole("button", { name: "Add date" }).click();
  await expect(dates.getByText("Departure added.")).toBeVisible();
  await page.goto(publicUrl);
  await expect(page.getByText("9 March 2031")).toBeVisible();
  await expect(page.getByText("₹11,000")).toBeVisible();
  await dates.getByRole("button", { name: "Remove 9 March 2031" }).click();
  await expect(dates.getByText("9 March 2031")).toHaveCount(0);
  await page.reload();
  await expect(page.getByText("9 March 2031")).toHaveCount(0);
});

test("the second of two people is told, and keeps their typing", async () => {
  const other = await admin.context().newPage();
  await other.goto(tourUrl); await admin.goto(tourUrl);
  await section(other, "Details").getByLabel("Main place").fill("Gulmarg");
  await section(other, "Details").getByRole("button", { name: "Save details" }).click();
  await expect(section(other, "Details").getByText("Saved.")).toBeVisible();
  const mine = section(admin, "Details");
  await mine.getByLabel("Main place").fill("Sonamarg");
  await mine.getByRole("button", { name: "Save details" }).click();
  await expect(mine.getByText("Someone else changed this tour")).toBeVisible();
  await expect(mine.getByLabel("Main place")).toHaveValue("Sonamarg");
  await other.close();
});

test("archiving takes the tour off the site and the log tells the story", async ({ page }) => {
  await admin.goto(tourUrl);
  await admin.getByRole("button", { name: "Archive" }).click();
  await expect(admin.getByText("Visitors can no longer see it")).toBeVisible();
  expect((await page.goto(publicUrl))!.status()).toBe(404);
  await admin.goto("/admin/log");
  await expect(admin.getByText("Selling price: ₹0 to ₹9,990").first()).toBeVisible();
  await expect(admin.getByText("Test Staff").first()).toBeVisible();
});

test("an offer's gift shows on the site, and each confirmed booking takes one", async ({ page }) => {
  await admin.goto("/admin/offers");
  await admin.getByRole("button", { name: "Add an offer" }).click();
  const pop = admin.getByRole("dialog", { name: "Add an offer" });
  await pop.getByLabel("Title").fill(TITLE);
  await pop.getByLabel("Description").fill("A test offer");
  await pop.getByLabel("Only for the first").fill("3");
  await pop.getByLabel("Goa, 9 days").check();
  await pop.getByRole("button", { name: "Add offer" }).click();
  await expect(pop.getByText("Say what the gift is")).toBeVisible();
  await pop.getByLabel("Gift with a booking").fill("Trolley bag");
  await pop.getByLabel("Smallest booking").fill("20,000");
  await pop.getByLabel("Given to people not on the Winners page").fill("1");
  await pop.getByLabel("Lucky draw prize").fill("Dinner for two");
  await pop.getByLabel("People who win the draw").fill("1");
  await pop.getByRole("button", { name: "Add offer" }).click();
  await expect(admin.getByText("Added. The website is up to date.")).toBeVisible();
  const left = (n: number) => expect(async () => { // The site follows a moment after the save.
    for (const path of n ? ["/", "/offers"] : ["/offers"]) { await page.goto(path); await expect(page.getByText(`${n} of 3 left`), path).toBeVisible({ timeout: 1000 }); }
    await page.goto("/tours/goa-9d");
    await expect(page.getByText(`${TITLE}.`)).toHaveCount(n ? 1 : 0, { timeout: 1000 }); // Once they are gone, another offer may still have some.
    if (n) await expect(page.getByText(`Free trolley bag, ${n} left`)).toBeVisible({ timeout: 1000 });
  }).toPass({ timeout: 12_000 });
  await left(2);
  await page.goto("/tours/kashmir-10d");
  await expect(page.getByText(`${TITLE}.`)).toHaveCount(0);
  // Goa is ₹12,990 a person: the booking for one is too small to earn a gift.
  for (const [n, people] of [[1, 2], [2, 1], [3, 5]] as const) await db.query(`insert into booking (submission_id, tour_id, tour_slug, tour_title, days, depart_on, date_open, travellers, price_paise, name, phone) values (gen_random_uuid(), 1, 'goa-9d', 'Goa', 9, current_date + 40, false, $1, 1299000, $2, '9876543210')`, [people, `${TITLE} ${n}`]);
  for (const [n, then] of [[1, 1], [2, 1], [3, 0]] as const) {
    await admin.goto("/admin/bookings");
    await admin.getByRole("row").filter({ hasText: `${TITLE} ${n}` }).last().getByRole("button", { name: /^Confirm/ }).click();
    await expect.poll(async () => (await db.query(`select status from booking where name = $1`, [`${TITLE} ${n}`])).rows[0].status).toBe("confirmed");
    await left(then);
  }
  await page.goto("/offers");
  await expect(page.getByRole("heading", { name: "Every trolley bag has been claimed" })).toBeVisible();
});

test("winners: staff hand over gifts, an admin draws and adds people", async () => {
  const row = (p: Page, n: string) => p.getByRole("table").getByRole("row").filter({ hasText: n }), offer = (p: Page) => p.getByRole("list", { name: "Offers with prizes" }).getByRole("listitem").filter({ hasText: TITLE });
  await staff.goto("/admin/winners");
  await expect(offer(staff).getByText("3 won, 1 given, 0 left")).toBeVisible(); // One was typed in as given.
  for (const name of ["Draw a winner", "Add a winner", "Remove"]) await expect(staff.getByRole("button", { name })).toHaveCount(0);
  await expect(row(staff, `${TITLE} 2`).getByRole("cell").nth(1).getByText(TITLE)).toHaveCount(0); // Too small, though another offer may have a gift for it.
  await row(staff, `${TITLE} 1`).getByRole("button", { name: /^Mark as given/ }).click();
  await expect(row(staff, `${TITLE} 1`)).toHaveCount(0);
  await expect(offer(staff).getByText("3 won, 2 given, 0 left")).toBeVisible();
  await staff.getByRole("navigation", { name: "Winner lists" }).getByRole("link", { name: /Given/ }).click();
  await expect(row(staff, `${TITLE} 1`).getByText("by Test Staff")).toBeVisible();

  await admin.goto("/admin/winners");
  await expect(offer(admin).getByText("0 of 1 picked, 1 person in the draw")).toBeVisible(); // All three bookings have one number.
  admin.once("dialog", (d) => d.accept());
  await offer(admin).getByRole("button", { name: /^Draw a winner/ }).click();
  await expect(offer(admin).getByText(`The winner is ${TITLE}`)).toBeVisible();
  await expect(offer(admin).getByText("1 of 1 picked, 0 people in the draw")).toBeVisible();
  await expect(offer(admin).getByRole("button", { name: /^Draw a winner/ })).toHaveCount(0);

  await admin.getByRole("button", { name: "Add a winner" }).click();
  const pop = admin.getByRole("dialog", { name: "Add a winner" });
  await pop.getByLabel("Prize").selectOption({ label: `Trolley bag, ${TITLE}` });
  await pop.getByLabel("Name").fill(`${TITLE} by hand`);
  await pop.getByLabel("Mobile number").fill("98765 43999");
  await pop.getByRole("button", { name: "Add winner" }).click();
  await expect(pop.getByText("Every one of these has been won.")).toBeVisible();
  await db.query(`update offer set gift_places = 4 where title = $1`, [TITLE]);
  await pop.getByRole("button", { name: "Add winner" }).click();
  await expect(pop.getByText("is on the list.")).toBeVisible();
  await admin.goto("/admin/winners");
  admin.once("dialog", (d) => d.accept());
  await row(admin, `${TITLE} by hand`).getByRole("button", { name: /^Remove/ }).click();
  await expect(row(admin, `${TITLE} by hand`)).toHaveCount(0);

  const remove = async () => { await admin.goto("/admin/offers"); await admin.getByRole("link", { name: TITLE }).click(); admin.once("dialog", (d) => d.accept()); await admin.getByRole("button", { name: "Remove this offer" }).click(); };
  await remove();
  await expect(admin.getByText("so it stays for your records")).toBeVisible();
  await db.query(`delete from winner where offer_title = $1 or name like $1 || '%'`, [TITLE]);
  await db.query(`delete from booking where name like $1`, [`${TITLE}%`]);
  await remove();
  await expect(admin).toHaveURL(/\/admin\/offers$/);
});

test("an enquiry reaches the inbox and moves along", async () => {
  await db.query(`insert into enquiry (submission_id, name, phone, source, ip_hash, subject, travellers, branch) values (gen_random_uuid(), $1, '9876543210', '/contact', 'x', 'Goa, 5 days', 3, 'Howrah')`, [TITLE]);
  await staff.goto("/admin");
  const row = staff.getByRole("row").filter({ hasText: TITLE }), next = row.getByRole("cell").last().getByRole("button"), note = row.getByLabel("Office Staff note");
  const open = async (list: string) => { const tab = staff.getByRole("navigation", { name: "Enquiry lists" }).getByRole("link", { name: list }); await tab.click(); await expect(tab).toHaveAttribute("aria-current", "page"); /* The old list can hold the same row. */ await expect(row).toHaveCount(1); };
  await expect(staff.getByRole("columnheader")).toHaveText(["Customer", "Received & branch", "About", "Message", "Office Staff note and next step"]);
  await expect(row.getByRole("cell").nth(1)).toHaveText(/(am|pm)Howrah$/);
  await expect(row.getByRole("cell").nth(2)).toHaveText(/Goa, 5 days3 people$/);
  await expect(row.getByRole("link", { name: /WhatsApp|Email/ })).toHaveCount(0);
  await expect(row.getByRole("combobox")).toHaveCount(0);
  await expect(staff.getByRole("searchbox")).toHaveCount(0);

  await expect(next).toHaveText([/^Save/, /^Mark as contacted/, /^Close/]);
  await note.fill("Call on Friday");
  await next.nth(0).click();
  await expect(row.getByText("Saved.")).toBeVisible(); // Still in New.
  await note.fill("Call on Monday");
  await next.nth(1).click();
  await expect(row).toHaveCount(0);

  await open("Contacted");
  await expect(note).toHaveValue("Call on Monday"); // The step saved the note too.
  await expect(next).toHaveText([/^Save/, /^Close/]);
  await next.nth(1).click();
  await expect(row).toHaveCount(0);

  await open("Closed");
  await expect(next).toHaveText([/^Save/, /^Reopen/]);
  await next.nth(1).click();
  await expect(row).toHaveCount(0);
  await open("Contacted");
});

test("other content: add, show, change, remove", async ({ page }) => {
  for (const [kind, name] of [["offers", "an offer"], ["hotels", "a hotel"], ["gallery", "an album"], ["categories", "a kind of trip"], ["branches", "a branch"]] as const) {
    await admin.goto(`/admin/${kind}`);
    await admin.getByRole("button", { name: `Add ${name}` }).click();
    const pop = admin.getByRole("dialog", { name: `Add ${name}` });
    await expect(pop.getByRole("textbox").first()).toBeVisible();
    for (const width of [320, 1280]) {
      await admin.setViewportSize({ width, height: 800 });
      expect([kind, width, await pop.evaluate((d) => d.scrollWidth <= d.clientWidth)]).toEqual([kind, width, true]);
      expect((await new AxeBuilder({ page: admin }).include("dialog[open]").withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze()).violations.map((v) => v.id)).toEqual([]);
    }
    await admin.mouse.click(5, 5); // A click beside the popup keeps what was typed.
    await expect(pop).toBeVisible();
  }
  await admin.getByRole("button", { name: "Add branch" }).click();
  await expect(admin.getByText("Fill this in.").first()).toBeVisible();
  await admin.getByLabel("Branch name").fill(TITLE);
  await admin.getByLabel("Address").fill("1 Test Road");
  await admin.getByLabel("Phone numbers").fill("98765 43210, Asha");
  await admin.getByRole("button", { name: "Add branch" }).click();
  await expect(admin.getByText("Added. The website is up to date.")).toBeVisible();
  await expect(admin.getByRole("dialog")).toHaveCount(0);
  await page.goto("/branches");
  await expect(page.getByRole("heading", { name: TITLE })).toBeVisible();
  await admin.getByRole("link", { name: TITLE }).click();
  admin.once("dialog", (d) => d.accept());
  await admin.getByRole("button", { name: "Remove this branch" }).click();
  await expect(admin).toHaveURL(/\/admin\/branches$/);
  await page.reload();
  await expect(page.getByRole("heading", { name: TITLE })).toHaveCount(0);
});

test("a hotel's new rate shows at once", async ({ page }) => {
  await page.goto("/hotels");
  await admin.goto("/admin/hotels/1");
  const rate = admin.getByLabel("Selling rate"), before = await rate.inputValue();
  for (const [typed, shown] of [["1234", 1], [before, 0]] as const) {
    await rate.fill(typed);
    await admin.getByRole("button", { name: "Save", exact: true }).click();
    await expect(admin.getByText("Saved. The website is up to date.")).toBeVisible();
    await page.reload();
    await expect(page.getByText("₹1,234", { exact: true })).toHaveCount(shown);
  }
});

test("staff see who is on the current, upcoming and past trips, and who is in charge", async () => {
  const day = (n: number) => new Date(Date.now() + 5.5 * 3_600_000 + n * 86_400_000).toISOString().slice(0, 10);
  for (const [name, start, status] of [["Now One", -1, "confirmed"], ["Now Two", -1, "confirmed"], ["Soon", 9, "confirmed"], ["Gone", -30, "confirmed"], ["Unsure", 9, "requested"]] as const)
    await db.query(`insert into booking (submission_id, tour_id, tour_slug, tour_title, days, depart_on, date_open, travellers, price_paise, name, phone, status) values (gen_random_uuid(), 999999, 'zz', $1, 4, $2, false, 2, 100, $3, '9876543210', $4)`, [TITLE, day(start), name, status]);
  try {
    await staff.goto("/admin");
    await staff.getByRole("link", { name: "Tours", exact: true }).click();
    const lists = staff.getByRole("navigation", { name: "Tour lists" }), trip = staff.getByRole("listitem").filter({ has: staff.getByRole("heading", { name: TITLE }) });
    await expect(lists.getByRole("link")).toHaveText([/Current/, /Upcoming/, /Past/]);
    for (const [list, badge, count, who, not] of [["Current", "Day 2 of 4", "4 travellers in 2 bookings", "Now Two", "Soon"], ["Upcoming", "Starts in 9 days", "2 travellers in 1 booking", "Soon", "Unsure"], ["Past", "Completed", "2 travellers in 1 booking", "Gone", "Soon"]] as const) {
      await lists.getByRole("link", { name: list }).click();
      await expect(trip.getByText(badge)).toBeVisible();
      await expect(trip.getByText(count)).toBeVisible();
      await expect(trip.getByRole("columnheader")).toHaveText(["Traveller", "Booking & branch", "People & price", "Message", "Office Staff note"]);
      await expect(trip.getByText("Nobody yet")).toBeVisible();
      await expect(trip.getByText("Choose Office Staff")).toHaveCount(0); // Only an admin chooses.
      await expect(trip.getByText(who, { exact: true }).first()).toBeVisible();
      await expect(trip.getByText(not, { exact: true })).toHaveCount(0);
      for (const width of [375, 1280]) {
        await staff.setViewportSize({ width, height: 800 });
        expect((await new AxeBuilder({ page: staff }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze()).violations.map((v) => v.id)).toEqual([]);
        expect(await staff.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      }
    }
    await admin.goto("/admin/tours");
    await expect(admin.getByRole("navigation", { name: "Tour lists" }).getByRole("link")).toHaveText([/All tours/, /Current/, /Upcoming/, /Past/]);
    await expect(admin.getByRole("button", { name: "Add a tour" })).toBeVisible();
    await admin.goto("/admin/tours?show=coming");
    const mine = admin.getByRole("listitem").filter({ has: admin.getByRole("heading", { name: TITLE }) });
    await mine.getByText("Choose Office Staff").click();
    await mine.getByLabel("Office Staff in charge").selectOption({ label: "Test Staff, Howrah" });
    await mine.getByRole("button", { name: "Save" }).click();
    await expect(mine.getByText("Change Office Staff")).toBeVisible();
    await staff.goto("/admin/tours?show=coming");
    await expect(trip.getByText("Test Staff", { exact: true })).toBeVisible();
    await expect(trip.getByText("Howrah, Office Staff")).toBeVisible();
    await expect(trip.getByText(mailOf(PHONE.staff))).toBeVisible();
    await expect(trip.locator(`a[href="tel:+91${PHONE.staff}"]`)).toBeVisible();
    expect((await new AxeBuilder({ page: admin }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze()).violations.map((v) => v.id)).toEqual([]);
  } finally { await db.query("delete from trip_staff where tour_id = 999999"); await db.query("delete from booking where tour_id = 999999 and tour_title = $1", [TITLE]); }
});

test("every list page has its tabs in the slim band, and no tab is cut off", async () => {
  for (const [page, path, label, names] of [[staff, "/admin", "Enquiry lists", [/New/, /Contacted/, /Closed/]], [staff, "/admin/bookings", "Booking lists", [/To confirm/, /Confirmed/, /Cancelled/]], [staff, "/admin/winners", "Winner lists", [/To give/, /Given/]], [staff, "/admin/tours", "Tour lists", [/Current/, /Upcoming/, /Past/]], [admin, "/admin/tours", "Tour lists", [/All tours/, /Current/, /Upcoming/, /Past/]]] as const) {
    await page.goto(path);
    const band = page.getByRole("main").locator("header"), tabs = band.getByRole("navigation", { name: label }).getByRole("link");
    await expect(tabs).toHaveText([...names]);
    for (const width of [320, 375, 768, 1280]) {
      await page.setViewportSize({ width, height: 800 });
      expect([path, width, await tabs.evaluateAll((all) => all.filter((t) => t.scrollWidth > t.clientWidth).length)]).toEqual([path, width, 0]);
    }
    expect((await band.boundingBox())!.height).toBeLessThan(120);
    await tabs.last().click();
    await expect(tabs.last()).toHaveAttribute("aria-current", "page");
  }
});

test("staff always see their branch, and an admin can change it", async () => {
  const shown = (name: string) => staff.getByText(`Your branch: ${name}`).filter({ visible: true });
  const card = admin.getByRole("row").filter({ hasText: "Test Staff" });
  await admin.goto("/admin/staff");
  await expect(admin.getByRole("columnheader")).toHaveText(["Name", "Email & phone", "Branch", "Role", "Login", "Actions"]);
  await expect(card.getByRole("cell").nth(2)).toHaveText(/Howrah$/);
  await expect(card.getByRole("cell").nth(3)).toHaveText(/Office Staff$/);
  await expect(card.getByRole("cell").nth(4)).toHaveText(/Working$/);
  for (const [name, move] of [["Howrah", "Rajshahi, Bangladesh"], ["Rajshahi, Bangladesh", "Howrah"]] as const) {
    for (const width of [320, 375, 1280]) for (const path of ["/admin", "/admin/bookings", "/admin/tours"]) {
      await staff.setViewportSize({ width, height: 800 });
      await staff.goto(path);
      await expect(shown(name)).toHaveCount(1);
      expect([width, await staff.evaluate(() => document.documentElement.scrollWidth <= innerWidth)]).toEqual([width, true]);
    }
    await admin.goto("/admin/staff");
    await card.getByText("Update Test Staff").click();
    await card.getByLabel("Branch").selectOption({ label: move });
    await card.getByRole("button", { name: "Update branch" }).click();
    await expect(card.getByText("Branch updated.")).toBeVisible();
    expect((await new AxeBuilder({ page: admin }).include("dialog[open]").withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze()).violations.map((v) => v.id)).toEqual([]);
    await admin.keyboard.press("Escape");
    await expect(card.getByRole("cell").nth(2)).toContainText(move);
  }
  await admin.goto("/admin");
  await expect(admin.getByText(/Your branch/)).toHaveCount(0); // Made with the command, so this admin has none yet, and can set it.
  await admin.goto("/admin/staff");
  const own = admin.getByRole("row").filter({ hasText: "(you)" });
  await expect(own.getByText("Choose a branch", { exact: true }).first()).toBeVisible();
  await own.getByText("Update Test Admin").click();
  for (const name of ["Update role", "Update login", "Switch account off", "Delete"]) await expect(own.getByRole("button", { name })).toHaveCount(0);
  await own.getByRole("button", { name: "Update branch" }).click();
  await expect(own.getByText("Choose a branch.")).toBeVisible();
  await own.getByLabel("Branch").selectOption({ label: "Howrah" });
  await own.getByRole("button", { name: "Update branch" }).click();
  await expect(own.getByText("Branch updated.")).toBeVisible();
  await admin.keyboard.press("Escape");
  await expect(own.getByRole("cell").nth(2)).toHaveText(/Howrah$/);
});

test("the icon beside your name shows your details", async () => {
  for (const [page, role, can] of [[admin, "Admin", /prices and office staff/], [staff, "Office Staff", /bookings, tours and winners/]] as const) for (const width of [1280, 375]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/admin");
    const icon = page.getByRole("button", { name: "Your details" }), box = page.getByRole("dialog", { name: page === admin ? "Test Admin" : "Test Staff" });
    await icon.click();
    for (const text of [role, /^\+91 \d/, can]) await expect(box.getByText(text, { exact: true }).first()).toBeVisible();
    await expect(box.getByText("phone.invalid")).toHaveCount(0);
    expect((await new AxeBuilder({ page }).include("dialog[open]").withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze()).violations.map((v) => v.id)).toEqual([]);
    await page.keyboard.press("Escape");
    await expect(box).toHaveCount(0);
    await expect(icon).toBeFocused();
  }
  for (const page of [admin, staff]) await page.setViewportSize({ width: 1280, height: 720 });
});

test("testimonials and an account page are not in the admin panel", async () => {
  await admin.goto("/admin");
  await expect(admin.getByRole("navigation", { name: "Admin" }).getByRole("link", { name: "Branches" })).toBeVisible();
  for (const [name, path] of [["Testimonials", "/admin/testimonials"], ["Your account", "/admin/account"]] as const) {
    await admin.goto("/admin");
    await expect(admin.getByRole("link", { name })).toHaveCount(0);
    expect((await admin.goto(path))!.status()).toBe(404);
  }
});

test("every page is accessible and fits a phone", async () => {
  test.setTimeout(90_000);
  const paths = ["/admin", "/admin/bookings", "/admin/winners", "/admin/winners?list=given", "/admin/tours", tourUrl, "/admin/tours/new", "/admin/hotels", "/admin/hotels/1", "/admin/offers/1", "/admin/gallery/1", "/admin/branches/1", "/admin/categories/batch", "/admin/staff", "/admin/log"];
  await Promise.all(([[375, "light"], [1280, "dark"]] as const).map(async ([width, colorScheme]) => {
    const page = await admin.context().newPage();
    await page.setViewportSize({ width, height: 800 });
    await page.emulateMedia({ colorScheme });
    for (const path of paths) {
      expect((await page.goto(path))!.status()).toBe(200);
      expect(await page.evaluate(() => [document.documentElement.dataset.theme, getComputedStyle(document.documentElement).colorScheme])).toEqual(["light", "light"]);
      const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
      expect([path, width, violations.map((v) => `${v.id}: ${v.nodes[0]!.html}`)]).toEqual([path, width, []]);
      expect([path, width, await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)]).toEqual([path, width, true]);
    }
    await page.close();
  }));
});

test("switching an account off ends its session at once", async ({ browser }) => {
  await admin.goto("/admin/staff");
  const card = admin.getByRole("row").filter({ hasText: "Test Staff" });
  await card.getByText("Update Test Staff").click();
  const role = async (to: string) => { await card.getByLabel("Role").selectOption(to); await card.getByRole("button", { name: "Update role" }).click(); await expect(card.getByText("Role updated.")).toBeVisible(); await expect.poll(async () => (await db.query(`select role from "user" where phone_number = $1`, [`91${PHONE.staff}`])).rows[0].role).toBe(to); };
  await role("admin");
  await staff.goto("/admin/branches/new");
  await staff.getByLabel("Branch name").fill(TITLE); await staff.getByLabel("Address").fill("Should not be saved"); await staff.getByLabel("Phone numbers").fill("98765 43210");
  await role("staff"); // The form is still open, but it no longer works for them.
  await staff.getByRole("button", { name: "Add branch" }).click();
  await expect(staff.getByText("Only an admin can do this.")).toBeVisible();
  admin.once("dialog", (d) => d.accept());
  await card.getByRole("button", { name: "Switch account off" }).click();
  await expect(card.getByText("Switched off", { exact: true })).toBeVisible();
  await staff.getByLabel("Branch name").fill(TITLE); await staff.getByLabel("Address").fill("Should not be saved"); await staff.getByLabel("Phone numbers").fill("98765 43210");
  await staff.getByRole("button", { name: "Add branch" }).click();
  await expect(staff.getByText("You are signed out")).toBeVisible();
  await expect(staff.getByLabel("Address")).toHaveValue("Should not be saved");
  await expect((await signIn(browser, PHONE.staff, FIRST)).getByText("The email or password is wrong, or the account is switched off.")).toBeVisible();

  await admin.keyboard.press("Escape");
  const remove = card.getByRole("button", { name: "Delete Test Staff" }), left = async () => (await db.query(`select id from "user" where phone_number = $1`, [`91${PHONE.staff}`])).rowCount;
  admin.once("dialog", (d) => d.dismiss());
  await remove.click();
  expect(await left()).toBe(1);
  admin.once("dialog", (d) => d.accept());
  await remove.click();
  await expect(card).toHaveCount(0);
  expect(await left()).toBe(0);
  await admin.goto("/admin/log");
  await expect(admin.getByText("Deleted Test Staff's account").first()).toBeVisible();
});
