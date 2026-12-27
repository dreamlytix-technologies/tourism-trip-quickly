import { PGlite } from "@electric-sql/pglite";
import { eq, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { randomUUID } from "node:crypto";
import { beforeAll, beforeEach, expect, it } from "vitest";
import * as schema from "@/db/schema";
import { listBookings, saveBookingState } from "@/lib/admin/bookings";
import { bookingsOf, cancelRequest, HOURLY, requestBooking } from "@/lib/booking";
import { priceEach } from "@/lib/price-each";
import { goNext } from "@/lib/traveller";

const now = new Date("2026-12-26T06:00:00Z"), ann = { id: "ann", email: "ann@x.in" }, bob = { id: "bob", email: "bob@x.in" };
const staff = { id: "s", name: "Staff", email: "s@x.in", role: "staff" as const };
const form = (o: Record<string, string> = {}) => { const f = new FormData(); for (const [k, v] of Object.entries({ submissionId: randomUUID(), date: "2027-02-10", travellers: "2", name: "Ann Roy", phone: "98765 43210", branch: "Howrah", ...o })) f.set(k, v); return f; };
let db: ReturnType<typeof drizzle<typeof schema>>;
beforeAll(async () => { db = drizzle(new PGlite(), { schema, casing: "snake_case" }); await migrate(db, { migrationsFolder: "drizzle" }); });
const groups = [{ people: 4, paise: 649000 }, { people: 6, paise: 569000 }, { people: 8, paise: 499000 }];
const base = { region: "national", mode: "train", days: 5, nights: 4, hub: "Srinagar", stops: [], itinerary: [], included: [], excluded: [], categories: [], listPaise: 200000, salePaise: 100000, terms: "standard", groupPrices: [], status: "published" } as const;
beforeEach(async () => {
  await db.execute(sql`truncate tour, departure, booking, audit, "user" restart identity cascade`);
  await db.insert(schema.user).values([{ ...ann, name: "Ann" }, { ...bob, name: "Bob" }]);
  await db.insert(schema.tour).values([{ ...base, slug: "a", title: "A", groupPrices: [], stops: [], itinerary: [], included: [], excluded: [], categories: [] }, { ...base, slug: "hidden", title: "H", status: "draft", groupPrices: [], stops: [], itinerary: [], included: [], excluded: [], categories: [] }]);
});
const only = async () => (await db.select().from(schema.booking))[0]!;

it("prices by departure, then group size, then the tour", () => {
  expect(priceEach({ salePaise: 1, groupPrices: [] }, 3)).toBe(1);
  expect([3, 4, 5, 6, 7, 8, 20].map((n) => priceEach({ salePaise: 1, groupPrices: groups }, n))).toEqual([null, 649000, 649000, 569000, 569000, 499000, 499000]);
  expect(priceEach({ salePaise: 1, groupPrices: groups }, 3, 500)).toBe(500);
});
it("only sends people on to our own booking pages", () => {
  expect(goNext("/tours/kashmir-10d/book")).toBe("/tours/kashmir-10d/book");
  for (const bad of ["https://evil.example", "//evil.example", "/tours/../admin/book", "/tours/a/book?x=//e", "/admin", undefined, ["/tours/a/book"]]) expect(goNext(bad)).toBe("/account");
});
it("saves a request with our price, whatever the form says, and once if pressed twice", async () => {
  const f = form({ pricePaise: "1", status: "confirmed", userId: "bob" });
  const id = await requestBooking(db, ann, "a", f, now);
  expect(await requestBooking(db, ann, "a", f, now)).toBe(id);
  expect(await db.$count(schema.booking)).toBe(1);
  expect(await only()).toMatchObject({ userId: "ann", email: "ann@x.in", pricePaise: 100000, status: "requested", travellers: 2, phone: "9876543210", dateOpen: false, tourTitle: "A" });
  f.set("travellers", "3"); // Went back, changed it and sent again.
  expect(await requestBooking(db, ann, "a", f, now)).not.toBe(id);
});
it("refuses tours that are not published, dates out of range and bad details", async () => {
  await expect(requestBooking(db, ann, "hidden", form(), now)).rejects.toThrow("not open for booking");
  for (const date of ["2026-12-26", "2026-01-01", "2029-01-01"]) await expect(requestBooking(db, ann, "a", form({ date }), now), date).rejects.toMatchObject({ errors: { date: expect.any(String) } });
  const wrong: Record<string, string>[] = [{ travellers: "0" }, { travellers: "31" }, { travellers: "2.5" }, { phone: "call me" }, { name: "" }, { date: "2027-02-31" }];
  await expect(requestBooking(db, ann, "a", form({ branch: "" }), now)).rejects.toThrow("Choose a branch.");
  for (const bad of wrong) await expect(requestBooking(db, ann, "a", form(bad), now)).rejects.toThrow();
  expect(await db.$count(schema.booking)).toBe(0);
});
it("keeps to open departures, their price and their seats, even at the same moment", async () => {
  await db.insert(schema.departure).values([{ tourId: 1, date: "2027-02-10", pricePaise: 150000, seatsTotal: 3 }, { tourId: 1, date: "2027-03-10", open: false }]);
  for (const date of ["2027-02-11", "2027-03-10"]) await expect(requestBooking(db, ann, "a", form({ date }), now)).rejects.toMatchObject({ errors: { date: "Choose one of the open dates." } });
  const both = await Promise.allSettled([requestBooking(db, ann, "a", form(), now), requestBooking(db, bob, "a", form(), now)]);
  expect(both.map((r) => r.status).sort()).toEqual(["fulfilled", "rejected"]);
  expect(both.find((r) => r.status === "rejected")).toMatchObject({ reason: { errors: { travellers: "Only 1 seat is left on this date." } } });
  const b = await only();
  expect(b).toMatchObject({ pricePaise: 150000, dateOpen: true });
  await cancelRequest(db, b.userId!, b.id); // The seats are free again.
  await requestBooking(db, bob, "a", form({ travellers: "3" }), now);
});
it("limits how many one account sends in an hour", async () => {
  for (let i = 0; i < HOURLY; i++) await requestBooking(db, ann, "a", form(), now);
  await expect(requestBooking(db, ann, "a", form(), now)).rejects.toThrow("several bookings");
  await requestBooking(db, bob, "a", form(), now);
  await requestBooking(db, ann, "a", form(), new Date(now.getTime() + 3_700_000));
});
it("shows people only their own bookings, without the staff note, and lets them cancel only a request", async () => {
  const id = await requestBooking(db, ann, "a", form(), now);
  await expect(cancelRequest(db, "bob", id)).rejects.toThrow();
  const f = new FormData(); f.set("status", "confirmed"); f.set("note", "paid cash");
  await saveBookingState(db, staff, id, f);
  expect(await bookingsOf(db, "bob")).toEqual([]);
  const [mine] = await bookingsOf(db, "ann");
  expect(mine).toMatchObject({ status: "confirmed" });
  expect(mine).not.toHaveProperty("note");
  await expect(cancelRequest(db, "ann", id)).rejects.toThrow("can no longer");
  expect((await db.select().from(schema.audit)).map((a) => a.summary)).toEqual([`Moved booking TQ${1000 + id} to Confirmed`]);
  f.delete("status"); f.set("note", "paid by card"); // The note alone leaves it where it is.
  await saveBookingState(db, staff, id, f);
  expect(await only()).toMatchObject({ status: "confirmed", note: "paid by card" });
  expect((await listBookings(db, { status: "confirmed" })).total).toBe(1);
  f.set("status", "gone");
  await expect(saveBookingState(db, staff, id, f)).rejects.toThrow();
});
it("keeps the booking when the account or the tour goes", async () => {
  await requestBooking(db, ann, "a", form(), now);
  await db.delete(schema.user).where(eq(schema.user.id, "ann"));
  await db.execute(sql`truncate tour restart identity cascade`);
  expect(await only()).toMatchObject({ userId: null, name: "Ann Roy", tourTitle: "A" });
});
