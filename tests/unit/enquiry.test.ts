import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { randomUUID } from "node:crypto";
import { beforeEach, describe, expect, it } from "vitest";
import * as schema from "@/db/schema";
import { enquirySchema, saveEnquiry } from "@/lib/enquiry";

const input = (o: Record<string, unknown> = {}) => ({ submissionId: randomUUID(), name: "Test Traveller", phone: "98765 43210", branch: "Howrah", source: "/contact", ...o });
const ok = (o: Record<string, unknown>) => enquirySchema.safeParse(input(o)).success;

describe("enquiry details", () => {
  it.each(["98765 43210", "+91 98765-43210", "09876543210", "+880 1911-694826", "01911694826", "+44 7911 123456"])("accepts %s", (phone) => expect(ok({ phone })).toBe(true));
  it.each(["", "call me", "12345", "1234567890", "98765432109876543"])("rejects %j", (phone) => expect(ok({ phone })).toBe(false));
  it("treats empty optional fields as missing and rejects oversized ones", () => {
    expect(enquirySchema.parse(input({ email: "", travellers: "", message: " " }))).toMatchObject({ email: undefined, travellers: undefined, message: undefined });
    expect(ok({ message: "a".repeat(2001) })).toBe(false);
    expect(ok({ email: "nope" })).toBe(false);
  });
  it("needs a branch", () => {
    for (const branch of ["", " ", undefined]) expect(ok({ branch }), String(branch)).toBe(false);
  });
});

describe("saving enquiries", () => {
  let db: ReturnType<typeof drizzle<typeof schema>>;
  beforeEach(async () => {
    db = drizzle(new PGlite(), { schema, casing: "snake_case" });
    await migrate(db, { migrationsFolder: "drizzle" });
  });
  it("saves a repeated submission once", async () => {
    const e = enquirySchema.parse(input());
    await Promise.all([saveEnquiry(db, e, "a"), saveEnquiry(db, e, "a")]);
    expect(await saveEnquiry(db, e, "a")).toEqual({ ok: true });
    expect(await db.$count(schema.enquiry)).toBe(1);
  });
  it("refuses the sixth enquiry in an hour from one phone, even when sent at once", async () => {
    const send = (phone: string, at?: Date) => saveEnquiry(db, enquirySchema.parse(input({ phone })), "a", at);
    const sent = await Promise.all(Array.from({ length: 8 }, () => send("9876543210")));
    expect(sent.filter((r) => r.ok)).toHaveLength(5);
    expect(await send("9876543211")).toEqual({ ok: true });
    expect(await send("9876543210", new Date(Date.now() + 3_700_000))).toEqual({ ok: true });
  });
  it("refuses a flood of different phones from one address", async () => {
    const send = (i: number, ip: string) => saveEnquiry(db, enquirySchema.parse(input({ phone: `98765432${10 + i}` })), ip);
    for (let i = 0; i < 30; i++) expect((await send(i, "a")).ok).toBe(true);
    expect(await send(31, "a")).toEqual({ ok: false, reason: "rate" });
    expect(await send(31, "b")).toEqual({ ok: true });
  });
});
