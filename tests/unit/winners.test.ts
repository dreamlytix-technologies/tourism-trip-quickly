import { PGlite } from "@electric-sql/pglite";
import { asc, eq, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { beforeAll, beforeEach, expect, it } from "vitest";
import * as schema from "@/db/schema";
import { saveBookingState } from "@/lib/admin/bookings";
import { getContent, removeContent, saveContent } from "@/lib/admin/content";
import type { Person } from "@/lib/admin/types";
import { addWinner, drawWinner, giveWinner, listWinners, prizeOffers, prizesOf, removeWinner } from "@/lib/admin/winners";
import { todayInIndia } from "@/lib/dates";

const admin: Person = { id: "a", name: "Admin", email: "a@x.in", role: "admin" };
const form = (o: Record<string, string | string[]>) => { const f = new FormData(); for (const [k, v] of Object.entries(o)) for (const x of [v].flat()) f.append(k, x); return f; };
let db: ReturnType<typeof drizzle<typeof schema>>;
beforeAll(async () => { db = drizzle(new PGlite(), { schema, casing: "snake_case" }); await migrate(db, { migrationsFolder: "drizzle" }); });
beforeEach(async () => { await db.execute(sql`truncate offer, booking, winner, audit restart identity cascade`); });

const base = { title: "Goodbye", summary: "S", startsOn: "2026-12-15", endsOn: "2026-12-31", tourSlugs: ["goa-9d"], gift: "Trolley bag", giftPlaces: "2", giftMinPaise: "10,000", giftGiven: "0" };
const offer = (o: Record<string, string | string[]> = {}, id: string | null = null) => saveContent(db, admin, "offers", id, form({ ...base, ...o }));
let phone = 9_800_000_000;
const book = async (name: string, o: Partial<typeof schema.booking.$inferInsert> = {}) => (await db.insert(schema.booking).values({
  submissionId: crypto.randomUUID(), tourId: 1, tourSlug: "goa-9d", tourTitle: "Goa", days: 9, departOn: "2027-02-01", dateOpen: false, travellers: 1, pricePaise: 1_299_000, name, phone: String(++phone), branch: "Howrah", createdAt: new Date(`2026-12-20T0${name.length}:00:00Z`), ...o,
}).returning())[0]!.id;
const move = (id: number, status: string) => saveBookingState(db, admin, id, form({ status }));
const names = async (kind: "gift" | "draw" = "gift") => (await db.select().from(schema.winner).where(eq(schema.winner.kind, kind)).orderBy(asc(schema.winner.id))).map((w) => w.name);
const idOf = async (name: string) => (await db.select().from(schema.winner).where(eq(schema.winner.name, name)))[0]!.id;

it("gives the gift to the first confirmed bookings that qualify, and to no more than there are", async () => {
  await offer();
  const [a, b, c] = [await book("A"), await book("BB"), await book("CCC")];
  for (const id of [await book("small", { pricePaise: 900_000 }), await book("other", { tourSlug: "bali" }), await book("early", { createdAt: new Date("2026-12-14T10:00:00Z") }), await book("late", { createdAt: new Date("2026-12-31T19:00:00Z") })]) await move(id, "confirmed");
  expect(await names()).toEqual([]);
  await move(b, "confirmed"); await move(a, "confirmed"); await move(a, "confirmed"); await move(c, "confirmed");
  expect(await names()).toEqual(["BB", "A"]);
  expect((await prizeOffers(db))[0]).toMatchObject({ won: 2, given: 0, gift: { left: 0 }, draw: null });
  expect((await prizesOf(db, [a, c])).map((w) => w.prize)).toEqual(["Trolley bag"]);
});
it("counts the last hour of the last day in India, and a group whose price is not worked out yet", async () => {
  await offer();
  await move(await book("night", { createdAt: new Date("2026-12-31T18:00:00Z") }), "confirmed");
  await move(await book("group", { pricePaise: null, travellers: 12 }), "confirmed");
  expect(await names()).toEqual(["night", "group"]);
});
it("finds bookings confirmed before the offer was saved, oldest first, once", async () => {
  for (const n of ["CCC", "A", "BB"]) await move(await book(n), "confirmed");
  const id = await offer();
  expect(await names()).toEqual(["A", "BB"]);
  await offer({ summary: "New words" }, id);
  expect(await names()).toEqual(["A", "BB"]);
  await offer({ giftPlaces: "3" }, id);
  expect(await names()).toEqual(["A", "BB", "CCC"]);
  await offer({ giftPlaces: "1" }, id); // Nobody loses what they already won.
  expect(await names()).toHaveLength(3);
  expect((await prizeOffers(db))[0]!.gift!.left).toBe(0);
});
it("one booking gets one gift, from the newest offer that still has some", async () => {
  await offer({ title: "Old", gift: "Cap" }); await offer({ giftPlaces: "1" });
  for (const n of ["A", "BB"]) await move(await book(n), "confirmed");
  expect((await db.select().from(schema.winner).orderBy(asc(schema.winner.id))).map((w) => [w.name, w.prize])).toEqual([["A", "Trolley bag"], ["BB", "Cap"]]);
});
it("a cancelled booking frees its gift for the next in line, unless it was already given", async () => {
  await offer({ giftPlaces: "1" });
  const [a, b] = [await book("A"), await book("BB")];
  await move(a, "confirmed"); await move(b, "confirmed");
  await move(a, "cancelled");
  expect(await names()).toEqual(["BB"]);
  await giveWinner(db, admin, await idOf("BB"), true);
  await move(b, "cancelled"); await move(a, "requested"); await move(a, "confirmed");
  expect(await names()).toEqual(["BB"]);
  const { rows, counts } = await listWinners(db, { given: true });
  expect([rows[0]!.status, rows[0]!.givenBy, counts]).toEqual(["cancelled", "Admin", { waiting: 0, given: 1 }]);
  await giveWinner(db, admin, rows[0]!.id, false); // The bag came back, so the next one gets it.
  expect(await names()).toEqual(["A"]);
});
it("without a first day, the gift starts today and not with the oldest booking", async () => {
  await move(await book("old", { createdAt: new Date("2020-01-01") }), "confirmed");
  const id = await offer({ startsOn: "", endsOn: "" });
  expect([await names(), (await getContent(db, "offers", id))!.startsOn]).toEqual([[], todayInIndia()]);
});
it("adds someone who booked at a branch, once, while there are some left", async () => {
  const id = await offer({ giftPlaces: "1", giftGiven: "0" }), add = (o = {}) => addWinner(db, admin, form({ prize: "gift:goodbye", name: "Asha", phone: "98765 43210", branch: "Howrah", ...o }));
  await expect(add({ phone: "123" })).rejects.toMatchObject({ errors: { phone: expect.any(String) } });
  await expect(add({ prize: "draw:goodbye" })).rejects.toMatchObject({ errors: { prize: expect.any(String) } });
  await add();
  await expect(add({ phone: "+91 98765-43210" })).rejects.toMatchObject({ errors: { phone: expect.stringContaining("already") } });
  await expect(add({ phone: "98765 43211" })).rejects.toMatchObject({ errors: { prize: expect.any(String) } });
  await expect(removeContent(db, admin, "offers", id)).rejects.toThrow("1 person has won");
  await removeWinner(db, admin, await idOf("Asha"));
  await removeContent(db, admin, "offers", id);
  expect(JSON.stringify(await db.select().from(schema.audit))).not.toMatch(/Asha|43210/);
});
it("draws different people at random, never one number twice, and only as many as can win", async () => {
  await offer({ drawPrize: "Dinner", drawPlaces: "2", giftPlaces: "1" });
  await expect(drawWinner(db, admin, "goodbye")).rejects.toThrow("Nobody");
  for (const n of ["A", "BB"]) await move(await book(n, { phone: "9811111111", pricePaise: 100 }), "confirmed"); // One person, two small bookings.
  await addWinner(db, admin, form({ prize: "gift:goodbye", name: "Hand", phone: "9822222222" }));
  await book("asked");
  expect((await prizeOffers(db))[0]!.draw).toMatchObject({ entries: 2, drawn: 0 });
  await drawWinner(db, admin, "goodbye"); await drawWinner(db, admin, "goodbye");
  expect((await names("draw")).sort()).toEqual(["A", "Hand"]);
  await expect(drawWinner(db, admin, "goodbye")).rejects.toThrow("Every winner");
  await removeWinner(db, admin, (await db.select().from(schema.winner).where(eq(schema.winner.kind, "draw")))[0]!.id);
  expect((await prizeOffers(db))[0]!.draw).toMatchObject({ entries: 1, drawn: 1 });
});
it("a gift that came with a booking cannot be removed by hand", async () => {
  await offer(); await move(await book("A"), "confirmed");
  await expect(removeWinner(db, admin, await idOf("A"))).rejects.toThrow("Cancel the booking");
});
it("wants both a prize and a number of winners for a draw", async () => {
  await expect(offer({ drawPrize: "Dinner" })).rejects.toMatchObject({ errors: { drawPlaces: expect.any(String) } });
  await expect(offer({ drawPlaces: "3" })).rejects.toMatchObject({ errors: { drawPrize: expect.any(String) } });
});
