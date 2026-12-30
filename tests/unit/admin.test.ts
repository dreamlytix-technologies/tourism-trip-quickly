import { PGlite } from "@electric-sql/pglite";
import { eq, notInArray, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import sharp from "sharp";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import * as schema from "@/db/schema";
import { toPerson } from "@/lib/admin/access";
import { removeContent, saveContent, startValue, CONTENT, getContent } from "@/lib/admin/content";
import { dial, listEnquiries, saveEnquiryState } from "@/lib/admin/enquiries";
import { fromPaise, picture, toLines, toPaise, toPhone } from "@/lib/admin/fields";
import { clearLogins, LOGIN_LIMITS, mayTryLogin } from "@/lib/admin/login";
import { redraw } from "@/lib/admin/storage";
import { addDeparture, createTour, saveDeparture, saveDetails, savePrices, setStatus } from "@/lib/admin/tours";
import { CATEGORIES } from "@/lib/search";
import type { Person } from "@/lib/admin/types";

const admin: Person = { id: "a", name: "Admin", email: "a@x.in", role: "admin" }, staff: Person = { ...admin, id: "s", name: "Staff", role: "staff" };
const form = (o: Record<string, string | string[]>) => { const f = new FormData(); for (const [k, v] of Object.entries(o)) for (const x of [v].flat()) f.append(k, x); return f; };
let db: ReturnType<typeof drizzle<typeof schema>>;
// One database for the file, emptied before each test: building one takes over a second.
beforeAll(async () => { db = drizzle(new PGlite(), { schema, casing: "snake_case" }); await migrate(db, { migrationsFolder: "drizzle" }); });
beforeEach(async () => {
  await db.execute(sql`truncate tour, departure, hotel, branch, offer, winner, enquiry, audit, login_attempt restart identity cascade`);
  await db.delete(schema.category).where(notInArray(schema.category.slug, Object.keys(CATEGORIES)));
});

const basics = { title: "Test Valley", region: "national", mode: "train", days: "5", nights: "4" };
const details = { ...basics, hub: "Srinagar", stops: "Srinagar\n\nNowhere Known\n", included: "Meals", excluded: "", itinerary: ["Arrive", "", "Leave"], terms: "standard", featured: "", image: "", categories: ["honeymoon", "made-up"] };
const tour = async (id: number) => (await db.select().from(schema.tour).where(eq(schema.tour.id, id)))[0]!;
const version = async (id: number) => (await tour(id)).updatedAt.toISOString();
const ready = async () => {
  const id = await createTour(db, staff, form(basics));
  await saveDetails(db, staff, id, form({ ...details, version: await version(id) }));
  await savePrices(db, admin, id, form({ listPaise: "₹15,000", salePaise: "14,990", version: await version(id) }));
  return id;
};

describe("typing", () => {
  it.each([["14,990", 1499000], ["₹ 14990/-", 1499000], ["Rs. 99.5", 9950], ["1,00,000", 10000000], ["", null], ["-5", null], ["12.345", null], ["free", null], ["99999999999", null]])("reads the price %j", (t, p) => expect(toPaise(t)).toBe(p));
  it("writes a price back the way it was typed", () => expect([fromPaise(1499000), fromPaise(9950), fromPaise(null), fromPaise(0)]).toEqual(["14990", "99.50", "", "0"]));
  it.each([["98765 43210", "919876543210"], ["09876543210", "919876543210"], ["+91 98765-43210", "919876543210"], ["01911694826", "8801911694826"], ["+880 1911 694826", "8801911694826"], ["12345", null]])("reads the phone %j", (t, n) => expect(toPhone(t)).toBe(n));
  it("drops empty lines", () => expect(toLines(" a \r\n\n b")).toEqual(["a", "b"]));
  it("takes only our own pictures", () => {
    const ok = (v: string) => picture.safeParse(v).success;
    expect(["/uploads/123e4567-e89b-12d3-a456-426614174000.webp", "/media/tours/goa.jpg"].map(ok)).toEqual([true, true]);
    expect(["https://evil.example/a.jpg", "/media/../secret.jpg", "/uploads/x.webp", "//evil.example/media/a.jpg"].map(ok)).toEqual([false, false, false, false]);
  });
  it("dials numbers from elsewhere as they are", () => expect([dial("9876543210"), dial("+447911123456")]).toEqual(["919876543210", "447911123456"]));
});

describe("who may come in", () => {
  const u = { id: "1", name: "N", email: "e" };
  it("lets in active staff and admins only", () =>
    expect([toPerson({ ...u, role: "staff" })?.role, toPerson({ ...u, role: "admin" })?.role, toPerson({ ...u, role: "customer" }), toPerson({ ...u, role: "admin", banned: true }), toPerson(null)]).toEqual(["staff", "admin", null, null, null]));
  it("stops guessing, even in parallel, and recovers", async () => {
    const tries = await Promise.all(Array.from({ length: 9 }, () => mayTryLogin(db, "e", "ip")));
    expect(tries.filter(Boolean).length).toBeLessThanOrEqual(LOGIN_LIMITS.person);
    expect(await mayTryLogin(db, "e", "ip")).toBe(false);
    expect(await mayTryLogin(db, "e", "other")).toBe(true);
    expect(await mayTryLogin(db, "e", "ip", new Date(Date.now() + 16 * 60_000))).toBe(true);
    await clearLogins(db, "e", "ip");
    expect(await mayTryLogin(db, "e", "ip")).toBe(true);
  });
});

describe("tours", () => {
  it("starts as a draft with its own web name", async () => {
    const [a, b] = [await createTour(db, staff, form(basics)), await createTour(db, staff, form(basics))];
    expect([(await tour(a)).slug, (await tour(b)).slug, (await tour(a)).status]).toEqual(["test-valley-5d", "test-valley-5d-2", "draft"]);
  });
  it("goes on the site only when it is ready", async () => {
    const id = await createTour(db, staff, form(basics));
    await expect(setStatus(db, staff, id, "published")).rejects.toThrow("a price and at least one stop and a day plan");
    const done = await ready();
    await setStatus(db, staff, done, "published");
    expect((await tour(done)).status).toBe("published");
    await expect(saveDetails(db, staff, done, form({ ...details, itinerary: "", version: await version(done) }))).rejects.toThrow("a day plan");
  });
  it("keeps known places, unknown names and only real kinds of trip", async () => {
    const t = await tour(await ready());
    expect(t.stops).toEqual([{ name: "Srinagar", lat: 34.08, lng: 74.8 }, { name: "Nowhere Known", lat: null, lng: null }]);
    expect(t.itinerary).toEqual([{ day: 1, text: "Arrive" }, { day: 2, text: "Leave" }]);
    expect(t.categories).toEqual(["honeymoon"]);
  });
  it("refuses a second person's stale save", async () => {
    const id = await ready(), opened = await version(id);
    await saveDetails(db, staff, id, form({ ...details, title: "First", version: opened }));
    await expect(saveDetails(db, admin, id, form({ ...details, title: "Second", version: opened }))).rejects.toThrow("Someone else changed");
    await expect(saveDetails(db, admin, id, form({ ...details, title: "No version" }))).rejects.toThrow("Someone else changed");
    expect((await tour(id)).title).toBe("First");
  });
  it("lets only admins change prices, and logs the old and new price", async () => {
    const id = await ready();
    await expect(savePrices(db, staff, id, form({ listPaise: "1", salePaise: "1", version: await version(id) }))).rejects.toThrow("Only an admin");
    await saveDetails(db, staff, id, form({ ...details, salePaise: "1", listPaise: "1", version: await version(id) }));
    expect((await tour(id)).salePaise).toBe(1499000);
    const [log] = await db.select().from(schema.audit).where(eq(schema.audit.area, "prices"));
    expect(log!.changes).toEqual({ listPaise: [0, 1500000], salePaise: [0, 1499000] });
  });
  it("checks prices", async () => {
    const id = await ready(), v = await version(id);
    await expect(savePrices(db, admin, id, form({ listPaise: "100", salePaise: "200", version: v }))).rejects.toThrow("usual price");
    await expect(savePrices(db, admin, id, form({ listPaise: "200", salePaise: "100", groupPeople: ["4", "4"], groupPaise: ["90", "80"], version: v }))).rejects.toThrow("group prices");
    await savePrices(db, admin, id, form({ listPaise: "200", salePaise: "100", groupPeople: ["6", "4", ""], groupPaise: ["80", "90", ""], version: v }));
    expect((await tour(id)).groupPrices).toEqual([{ people: 4, paise: 9000 }, { people: 6, paise: 8000 }]);
  });
  it("adds dates once, not in the past, and keeps staff away from their price", async () => {
    const id = await ready(), now = new Date("2026-12-25T20:00:00Z"); // Already the 26th in India.
    await expect(addDeparture(db, staff, id, form({ date: "2026-12-25" }), now)).rejects.toThrow("later date");
    await expect(addDeparture(db, staff, id, form({ date: "2027-02-30" }), now)).rejects.toThrow("does not exist");
    await addDeparture(db, admin, id, form({ date: "2026-12-26", seatsTotal: "40", pricePaise: "16000" }), now);
    await expect(addDeparture(db, staff, id, form({ date: "2026-12-26" }), now)).rejects.toThrow("already leaves");
    const [d] = await db.select().from(schema.departure);
    await saveDeparture(db, staff, id, d!.id, form({ seatsTotal: "", pricePaise: "1" }));
    expect((await db.select().from(schema.departure))[0]).toMatchObject({ seatsTotal: null, open: false, pricePaise: 1600000 });
  });
});

describe("other content", () => {
  const hotel = { name: "Lake View", city: "Srinagar", area: "Dal", room: "Deluxe", stars: "3", services: "Wi-Fi", listPaise: "3000", salePaise: "2000", taxPaise: "100" };
  it("ignores a hotel rate sent by staff", async () => {
    const id = await saveContent(db, staff, "hotels", null, form(hotel));
    expect((await db.select().from(schema.hotel))[0]).toMatchObject({ slug: "lake-view", salePaise: 0 });
    await saveContent(db, admin, "hotels", id, form(hotel));
    await saveContent(db, staff, "hotels", id, form({ ...hotel, salePaise: "1", room: "Suite" }));
    expect((await db.select().from(schema.hotel))[0]).toMatchObject({ room: "Suite", salePaise: 200000 });
  });
  it("opens every kind of saved item in its form and saves it unchanged", async () => {
    await saveContent(db, staff, "branches", null, form({ name: "Test", kind: "branch", address: "Road", phones: "98765 43210, Rahul\n01911694826", sort: "5" }));
    const [b] = await db.select().from(schema.branch);
    expect(b!.phones).toEqual([{ number: "919876543210", contact: "Rahul" }, { number: "8801911694826" }]);
    await saveContent(db, staff, "branches", String(b!.id), form(Object.fromEntries(CONTENT.branches.fields.map((f) => [f.name, startValue(f, b!)]))));
    expect((await db.select().from(schema.branch))[0]).toEqual(b);
  });
  it("keeps original and used kinds of trip", async () => {
    await expect(removeContent(db, admin, "categories", "honeymoon")).rejects.toThrow("not removed");
    const id = await saveContent(db, staff, "categories", null, form({ name: "Snow trips", sort: "5" })), t = await ready();
    await saveDetails(db, staff, t, form({ ...details, categories: [id], version: await version(t) }));
    await expect(removeContent(db, staff, "categories", id)).rejects.toThrow("1 tour still uses");
    await saveDetails(db, staff, t, form({ ...details, categories: [], version: await version(t) }));
    await removeContent(db, staff, "categories", id);
    expect(await db.$count(schema.category)).toBe(9);
  });
  it("saves an offer's gift, and refuses numbers without one", async () => {
    const o = { title: "T", summary: "S", tourSlugs: ["goa-9d"], giftGiven: "0" };
    await expect(saveContent(db, admin, "offers", null, form({ ...o, giftPlaces: "20" }))).rejects.toMatchObject({ errors: { gift: expect.any(String) } });
    await expect(saveContent(db, admin, "offers", null, form({ ...o, gift: "Trolley bag", giftPlaces: "20", giftGiven: "21" }))).rejects.toMatchObject({ errors: { giftGiven: expect.any(String) } });
    const id = await saveContent(db, admin, "offers", null, form({ ...o, gift: "Trolley bag", giftPlaces: "20", giftMinPaise: "10,000" }));
    expect(await getContent(db, "offers", id)).toMatchObject({ gift: "Trolley bag", giftPlaces: 20, giftGiven: 0, giftMinPaise: 1_000_000 });
    expect(await getContent(db, "offers", await saveContent(db, admin, "offers", null, form(o)))).toMatchObject({ gift: null, giftPlaces: null, giftMinPaise: null });
  });
  it("checks offer dates", () => expect(saveContent(db, staff, "offers", null, form({ title: "T", summary: "S", startsOn: "2027-02-02", endsOn: "2027-02-01", tourSlugs: ["goa-9d"] }))).rejects.toMatchObject({ errors: { endsOn: expect.any(String) } }));
});

describe("enquiries", () => {
  it("finds people across lists and logs no personal details", async () => {
    await db.insert(schema.enquiry).values(["Asha 100%", "Bina"].map((name, i) => ({ submissionId: crypto.randomUUID(), name, phone: `+91987654321${i}`, source: "/", ipHash: "x" })));
    const all = await listEnquiries(db, { status: "new" });
    expect([all.total, all.counts]).toEqual([2, { new: 2 }]);
    const asha = all.rows.find((r) => r.name.startsWith("Asha"))!;
    await saveEnquiryState(db, staff, asha.id, form({ status: "contacted", note: "Call on Friday" }));
    expect((await listEnquiries(db, { status: "contacted" })).rows[0]!.note).toBe("Call on Friday");
    await saveEnquiryState(db, staff, asha.id, form({ note: "Call on Monday" })); // The note alone leaves it where it is.
    expect((await listEnquiries(db, { status: "contacted" })).rows[0]!.note).toBe("Call on Monday");
    await expect(saveEnquiryState(db, staff, asha.id, form({ status: "gone", note: "" }))).rejects.toThrow();
    expect(JSON.stringify(await db.select().from(schema.audit))).not.toMatch(/Asha|98765/);
  });
});

describe("photos", () => {
  it("shrinks and strips a photo, and refuses anything else", async () => {
    const big = await sharp({ create: { width: 3000, height: 1000, channels: 3, background: "red" } }).withExif({ IFD0: { Copyright: "secret" } }).jpeg().toBuffer();
    const m = await sharp(await redraw(big)).metadata();
    expect([m.format, m.width, m.height, m.exif]).toEqual(["webp", 2400, 800, undefined]);
    await expect(redraw(Buffer.from("<svg xmlns='http://www.w3.org/2000/svg' width='9' height='9'/>"))).rejects.toThrow("could not be read");
    await expect(redraw(Buffer.from("hello"))).rejects.toThrow("could not be read");
    await expect(redraw(new Uint8Array(4_000_001))).rejects.toThrow("too big");
  });
});
