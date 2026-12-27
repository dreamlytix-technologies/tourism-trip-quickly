import { describe, expect, it } from "vitest";
import { filterTours, parseFilters, toursPage, type TourCard } from "@/lib/search";

const card = (slug: string, title: string, stops: string[], days: number, price: number, o: Partial<TourCard> = {}): TourCard => ({
  id: 1, slug, title, stops, days, nights: days - 1, salePaise: price * 100, listPaise: price * 100, region: "national", mode: "join", image: null,
  categories: [], from: { name: "", code: "" }, to: { name: "", code: "" }, hub: "", departures: [], featured: null, groupPrices: [], ...o,
});
const tours = [
  card("kashmir", "Kashmir", ["Kolkata", "Srinagar"], 10, 14990, { categories: ["hill-station"] }),
  card("vizag", "Vizag & Araku Valley", ["Kolkata", "Visakhapatnam"], 6, 11990, { categories: ["batch"] }),
  card("bali", "Bali", ["Ngurah Rai", "Kuta"], 6, 44999, { region: "international", categories: ["batch"], departures: ["2027-03-04"] }),
  card("north", "North India", ["Varanasi", "Delhi"], 13, 24990),
];
const find = (p: Record<string, string>) => filterTours(tours, parseFilters(p)).map((t) => t.slug);

describe("tour search", () => {
  it.each([[" KASHMIR ", ["kashmir"]], ["vizag", ["vizag"]], ["visakhapatnam", ["vizag"]], ["Banaras", ["north"]], ["india", ["north"]], ["kashmir tour package", ["kashmir"]], ["trip to bali", ["bali"]], ["bali mars", ["bali"]], ["tours", ["vizag", "kashmir", "north", "bali"]], ["%", []], ["zzz", []], ["'; drop table tour", []]])("finds %j", (q, slugs) => {
    expect(find({ q })).toEqual(slugs);
  });
  it("combines filters", () => {
    expect(find({ category: "batch", budget: "20000" })).toEqual(["vizag"]);
    expect(find({ category: "batch", region: "international", length: "week" })).toEqual(["bali"]);
    expect(find({ sort: "price" })).toEqual(["vizag", "kashmir", "north", "bali"]);
  });
  it("matches a month only when a tour departs then", () => {
    expect(find({ month: "2027-03" })).toEqual(["bali"]);
    expect(find({ month: "2027-04" })).toEqual([]);
  });
  it("ignores junk values", () => {
    expect(find({ region: "moon", budget: "-1", length: "constructor", category: "toString", month: "2027-99", sort: "x" })).toHaveLength(4);
  });
});

it.each([
  [{}, "/domestic"], [{ region: "international" }, "/international"], [{ region: "south-india" }, "/domestic#south-india"], [{ region: "europe", budget: "50000" }, "/international?region=europe&budget=50000#find"],
  [{ q: "bali" }, "/international?q=bali#find"], [{ category: "batch" }, "/domestic?category=batch#find"], [{ category: "batch", region: "international" }, "/international?category=batch#find"], [{ q: "zzz", junk: "1" }, "/domestic?q=zzz#find"],
])("a search for %j opens %s", (asked, href) => expect(toursPage(tours, asked)).toBe(href));
