import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { cleanText } from "@/lib/clean";
import { longDate, upcoming } from "@/lib/dates";
import { rupees } from "@/lib/format";
import { mergeTours, type RawTour } from "@/lib/merge";
import { findPlace } from "@/lib/places";

const site = JSON.parse(readFileSync("content/site.json", "utf8"));
const raw = (oldSlug: string, title: string, days: number, o: Partial<RawTour> = {}) =>
  ({ oldSlug, title, days, order: 0, onHomeCard: false, onHomeFooter: false, ...o }) as RawTour;

describe("imported content", () => {
  it("fixes spelling without touching facts", () => {
    expect(cleanText("Gellery Sringar sightseen")).toBe("Gallery Srinagar sightseeing");
    expect(cleanText("around 56 km , 2730 MTR")).toBe("around 56 km, 2730 metres");
  });
  it("keeps the home page tour when two share a destination and length", () => {
    const r = mergeTours([raw("andaman", "Andaman", 7, { onHomeFooter: true, order: 9 }), raw("andaman-5", "Andaman", 7, { onHomeCard: true }), raw("goa-9", "Goa", 9), raw("goa-6", "Goa", 6), raw("test", "Test", 2)]);
    expect(r.kept.map((t) => t.oldSlug)).toEqual(["andaman-5", "goa-9", "goa-6"]);
    expect(r.redirects).toEqual({ andaman: "andaman-7d", "andaman-5": "andaman-7d", "goa-9": "goa-9d", "goa-6": "goa-6d" });
  });
  it("sends every old tour page to a tour that exists", () => {
    const slugs = new Set(site.tours.map((t: { slug: string }) => t.slug));
    expect(Object.keys(site.redirects)).toHaveLength(75);
    expect(Object.values(site.redirects).filter((s) => !slugs.has(s))).toEqual([]);
  });
  it("places every stop on the map", () => {
    const stops = site.tours.flatMap((t: RawTour) => [t.hub, ...t.route]);
    expect(stops.filter((s: string) => !findPlace(s))).toEqual([]);
  });
  it("has a full itinerary, a photo and a sane price for every tour", () => {
    for (const t of site.tours as RawTour[]) {
      expect(t.itinerary.length, t.title).toBeGreaterThan(0);
      expect(t.image, t.title).toBeTruthy();
      expect(t.salePaise, t.title).toBeGreaterThan(100_000);
      expect(t.salePaise, t.title).toBeLessThanOrEqual(t.listPaise);
    }
  });
});

describe("published terms and group prices", () => {
  const by = (slug: string) => site.tours.find((t: { slug: string }) => t.slug === slug) as RawTour;
  it("keeps each tour's own payment terms", () => {
    expect(by("kashmir-10d").terms).toBe("standard");
    expect(by("nepal-9d").terms).toBe("half");
    expect(by("sundarbans-3d").terms).toBe("half-30");
  });
  it("shows the smallest group's price as the main price", () => {
    expect(by("gangtok-3d").groupPrices.at(-1)).toEqual({ people: 8, paise: 549_000 });
    const grouped = (site.tours as RawTour[]).filter((t) => t.groupPrices.length);
    expect(grouped).toHaveLength(6);
    for (const t of grouped) expect(t.groupPrices[0]!.paise).toBe(t.salePaise);
  });
});

describe("dates and money", () => {
  it("hides a departure once its day has ended in India", () => {
    expect(upcoming(["2026-12-25"], new Date("2026-12-25T23:00:00+05:30"))).toEqual(["2026-12-25"]);
    expect(upcoming(["2026-12-25"], new Date("2026-12-26T00:01:00+05:30"))).toEqual([]);
  });
  it("formats for India", () => {
    expect(rupees(17_500_000)).toBe("₹1,75,000");
    expect(longDate("2027-01-05")).toBe("5 January 2027");
  });
});
