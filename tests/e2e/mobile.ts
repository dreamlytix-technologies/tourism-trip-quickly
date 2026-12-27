import { expect, type Page } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { randomInt } from "node:crypto";

/** A made-up number for this run. Needs OTP_ON_SCREEN=1, so nothing is ever sent to it. */
export const madeUp = () => `9${String(randomInt(1e9)).padStart(9, "0")}`;
/** Asks for a code in the open popup and gives it back. */
export async function codeFor(page: Page, number: string) {
  const pop = page.getByRole("dialog");
  await pop.getByLabel("Mobile number").fill(number);
  await pop.getByRole("button", { name: "Send code" }).click();
  await expect(pop.getByLabel("6-digit code")).toBeFocused();
  return /Your code is (\d{6})/.exec(await pop.getByRole("status").first().innerText())![1]!;
}
export async function enter(page: Page, code: string) {
  await page.getByRole("dialog").getByLabel("6-digit code").fill(code);
  await page.getByRole("dialog").getByRole("button", { name: "Log in", exact: true }).click();
}
export async function openStaff(page: Page) {
  await page.goto("/about");
  await page.getByRole("button", { name: "Login", exact: true }).click();
  await page.getByRole("button", { name: /Staff login/ }).click();
}
/** The email a made-up staff member uses, so CLEAN finds it by the number. */
export const mailOf = (number: string) => `91${number}@example.com`;
export async function staffIn(page: Page, email: string, password: string) {
  const pop = page.getByRole("dialog", { name: "Staff login" });
  await pop.getByLabel("Email").fill(email);
  await pop.getByLabel("Password", { exact: true }).fill(password);
  await pop.getByRole("button", { name: "Log in", exact: true }).click();
}
/** Makes an admin with the command and gives back the password it prints. */
export const newAdmin = (number: string) => /Password: (\S+)/.exec(execFileSync("pnpm", ["admin:create", "Test Admin", mailOf(number), number], { encoding: "utf8" }))![1]!;
/** Removes everything these numbers left behind. */
export const CLEAN = [
  `delete from booking where user_id in (select id from "user" where phone_number = any($1))`, `delete from audit where user_id in (select id from "user" where phone_number = any($1))`,
  `delete from login_attempt where right(email, 12) = any($1) or left(email, 12) = any($1)`, `delete from verification where right(identifier, 12) = any($1)`, `delete from "user" where phone_number = any($1)`,
];
