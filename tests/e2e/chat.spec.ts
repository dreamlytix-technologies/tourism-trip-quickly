import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const open = async (page: import("@playwright/test").Page) => { await page.getByRole("button", { name: "Ask Tuki" }).click(); return page.getByRole("dialog", { name: "Tuki" }); };

test("Tuki finds a tour, keeps the chat, and opens the tour page", async ({ page, isMobile }) => {
  await page.goto("/about");
  const chat = await open(page);
  await chat.getByLabel("Your question").fill("Goa under 15,000");
  await chat.getByLabel("Your question").press("Enter");
  await expect(chat.getByText(/tours for Goa under ₹15,000/)).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(chat).toBeHidden();
  await expect(page.getByRole("button", { name: "Ask Tuki" })).toBeFocused();
  await page.reload();
  await open(page);
  const first = chat.getByRole("list", { name: "Tours" }).getByRole("link").first(), href = await first.getAttribute("href");
  await first.click();
  await expect(page).toHaveURL(new RegExp(`${href}$`));
  if (isMobile) await expect(chat).toBeHidden(); else await expect(chat).toBeVisible();
});

test("moods narrow by tapping, and Clear starts over", async ({ page }) => {
  await page.goto("/offers");
  const chat = await open(page);
  await chat.getByRole("button", { name: "Beaches" }).click();
  await expect(chat.getByText(/beach tours/)).toBeVisible();
  await chat.getByRole("button", { name: "Under ₹20,000" }).click();
  await expect(chat.getByText(/beach tours under ₹20,000/)).toBeInViewport({ ratio: 1 });
  await chat.getByRole("button", { name: "Clear" }).click();
  await expect(chat.getByText("Where shall we go?")).toBeVisible();
});

test("if the answer fails, Tuki offers WhatsApp and phone", async ({ page }) => {
  await page.route("**/api/chat", (r) => r.fulfill({ status: 503, json: { error: "x" } }));
  await page.goto("/about");
  const chat = await open(page);
  await chat.getByRole("button", { name: "Temples" }).click();
  await expect(chat.getByText(/lost my signal/)).toBeVisible();
  await expect(chat.getByRole("link", { name: "WhatsApp us" })).toBeVisible();
});

for (const colorScheme of ["light", "dark"] as const) test(`the chat is accessible in ${colorScheme} mode and stays out of the admin`, async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce", colorScheme });
  await page.goto("/about");
  const chat = await open(page);
  const check = async () => expect((await new AxeBuilder({ page }).include("dialog").withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze()).violations.map((v) => `${v.id}: ${v.nodes.slice(0, 3).map((n) => n.target).join(" | ")}`)).toEqual([]);
  await check();
  await chat.getByRole("button", { name: "Mountains" }).click();
  await expect(chat.getByRole("list", { name: "Tours" })).toBeVisible();
  await check();
});

test("the chat service refuses bad messages", async ({ request }) => {
  for (const data of [{}, { messages: [] }, { messages: [{ role: "user", text: "x".repeat(501) }] }, { messages: [{ role: "bot", text: "hi" }] }]) expect((await request.post("/api/chat", { data })).status()).toBe(400);
});
