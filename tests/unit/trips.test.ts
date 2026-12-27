import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { randomUUID } from "node:crypto";
import { beforeAll, expect, it } from "vitest";
import * as schema from "@/db/schema";
import { listTrips, saveTripStaff } from "@/lib/admin/trips";

const today = "2026-12-27";
let db: ReturnType<typeof drizzle<typeof schema>>;
beforeAll(async () => {
  db = drizzle(new PGlite(), { schema, casing: "snake_case" });
  await migrate(db, { migrationsFolder: "drizzle" });
  const tour = { region: "national", mode: "train", days: 3, nights: 2, hub: "X", listPaise: 2, salePaise: 1, terms: "standard" } as const, lists = () => ({ groupPrices: [], stops: [], itinerary: [], included: [], excluded: [], categories: [] });
  await db.insert(schema.tour).values([{ ...tour, ...lists(), slug: "a", title: "A", status: "published", image: "/a.jpg" }, { ...tour, ...lists(), slug: "b", title: "B", status: "draft" }]);
  await db.insert(schema.departure).values([{ tourId: 1, date: "2027-01-05" }, { tourId: 1, date: "2027-02-05" }, { tourId: 1, date: "2027-03-05", open: false }, { tourId: 2, date: "2027-01-06" }, { tourId: 1, date: "2026-12-01" }]);
  const b = (name: string, departOn: string, status: "requested" | "confirmed" | "cancelled" = "confirmed", travellers = 2) => ({ submissionId: randomUUID(), tourId: 1, tourSlug: "a", tourTitle: "A", days: 3, departOn, dateOpen: false, travellers, name, phone: "9876543210", status });
  await db.insert(schema.booking).values([b("last day", "2026-12-25"), b("first day", today), b("ended", "2026-12-24"), b("older", "2026-11-01"), b("two", "2027-01-05", "confirmed", 4), b("one", "2027-01-05"), b("asked", "2026-12-27", "requested"), b("off", "2027-01-05", "cancelled")]);
});
it("sorts confirmed trips by today's date, and counts each once", async () => {
  const seen = async (show: "now" | "coming" | "past") => (await listTrips(db, { show }, today)).trips.map((t) => [t.start, t.end, t.travellers, t.bookings.map((x) => x.name)]);
  expect(await seen("now")).toEqual([["2026-12-25", "2026-12-27", 2, ["last day"]], [today, "2026-12-29", 2, ["first day"]]]);
  // The open date in January has bookings, so it is one trip. February has none yet. Closed dates, drafts and past dates are left out.
  expect(await seen("coming")).toEqual([["2027-01-05", "2027-01-07", 6, ["one", "two"]], ["2027-02-05", "2027-02-07", 0, []]]);
  expect(await seen("past")).toEqual([["2026-12-24", "2026-12-26", 2, ["ended"]], ["2026-11-01", "2026-11-03", 2, ["older"]]]);
  expect(await listTrips(db, { show: "past", page: 99 }, today)).toMatchObject({ page: 1, pages: 1, counts: { now: 2, coming: 2, past: 2 }, trips: [{ image: "/a.jpg" }, {}] });
});
it("puts one active staff member in charge of a trip", async () => {
  const boss = { id: "boss", name: "Boss", email: "b@x.in", role: "admin" as const };
  await db.insert(schema.branch).values({ slug: "howrah", name: "Howrah", kind: "branch", address: "Road", phones: [], sort: 1 } as typeof schema.branch.$inferInsert);
  await db.insert(schema.user).values([{ ...boss }, { id: "s", name: "Sita", email: "s@x.in", role: "staff", branch: "howrah", phoneNumber: "919876543210" }, { id: "off", name: "Off", email: "o@x.in", role: "staff", banned: true }, { id: "c", name: "Customer", email: "c@x.in" }]);
  const at = async (start: string) => (await listTrips(db, { show: "coming" }, today)).trips.find((t) => t.start === start)?.staff;
  expect(await at("2027-01-05")).toBeNull();
  await saveTripStaff(db, boss, 1, "2027-01-05", "boss");
  await saveTripStaff(db, boss, 1, "2027-01-05", "s");
  expect(await at("2027-01-05")).toMatchObject({ name: "Sita", branch: "Howrah", phone: "919876543210", role: "staff" });
  expect(await at("2027-02-05")).toBeNull(); // The same tour on another day is another trip.
  for (const id of ["off", "c", "nobody"]) await expect(saveTripStaff(db, boss, 1, "2027-01-05", id), id).rejects.toMatchObject({ errors: { staff: expect.any(String) } });
  await expect(saveTripStaff(db, boss, 1, "2027-09-09", "s")).rejects.toThrow("no longer exists");
  await saveTripStaff(db, boss, 1, "2027-02-05", "s"); // An open date nobody has booked yet.
  await saveTripStaff(db, boss, 1, "2027-01-05", "");
  expect(await at("2027-01-05")).toBeNull();
  expect((await db.select().from(schema.audit)).map((a) => a.summary)).toEqual(["Put Boss in charge of A, 5 January 2027", "Put Sita in charge of A, 5 January 2027", "Put Sita in charge of A, 5 February 2027", "Took the office staff member off A, 5 January 2027"]);
});
