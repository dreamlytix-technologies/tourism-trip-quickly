import { expect, test } from "vitest";
import site from "../../content/site.json";
import { branches } from "../../content/company";
import { answer, type ChatFacts } from "../../src/lib/chat";
import type { TourCard } from "../../src/lib/search";

const tours = site.tours.map((t, i) => ({ ...t, id: i, stops: t.route, departures: [], groupPrices: t.groupPrices ?? [], featured: null })) as unknown as TourCard[];
const facts: ChatFacts = { tours, branches, hotels: site.hotels };
const ask = (...said: string[]) => answer(said.map((text) => ({ role: "user" as const, text })), facts, () => 0);
const bySlug = (slug: string) => tours.find((t) => t.slug === slug)!;
const found = (...said: string[]) => ask(...said).tours?.map((t) => bySlug(t.slug)) ?? [];

test("a place, a budget and a length each narrow the tours", () => {
  expect(found("Goa under 15,000").length).toBeGreaterThan(0);
  for (const t of found("Goa under 15,000")) { expect(t.title).toContain("Goa"); expect(t.salePaise).toBeLessThanOrEqual(1_500_000); }
  for (const t of found("beaches", "Under ₹20,000", "5 to 7 days")) { expect(t.categories).toContain("batch"); expect(t.salePaise).toBeLessThanOrEqual(2_000_000); expect(t.days).toBeGreaterThanOrEqual(5); expect(t.days).toBeLessThanOrEqual(7); }
  for (const words of ["20k", "20 thousand", "rs 20000", "₹20,000"]) for (const t of found(`trip in ${words}`)) expect(t.salePaise, words).toBeLessThanOrEqual(2_000_000);
  expect(found("europe 2 lakh").map((t) => t.title)).toEqual(["Europe"]);
  for (const t of found("trips abroad")) expect(t.region).toBe("international");
});
test("spelling slips, other names and stops still find the place", () => {
  expect(found("kasmir tour")[0]!.title).toMatch(/Kashmir/);
  expect(found("darjiling")[0]!.title).toBe("Darjeeling");
  expect(found("sikkim")[0]!.title).toMatch(/Gangtok/);
  expect(found("i want to see pangong").every((t) => t.title === "Leh Ladakh")).toBe(true);
});
test("a new place starts afresh, and Start again forgets everything", () => {
  expect(found("honeymoon", "Varanasi").some((t) => !t.categories.includes("honeymoon"))).toBe(true);
  expect(ask("Goa", "Start again", "mountains").text).not.toContain("Goa");
});
test("when nothing fits it says so and shows the nearest", () => {
  const r = ask("Maldives under 10000");
  expect(r.text).toContain("no tour that fits"); expect(r.tours!.map((t) => t.title)).toEqual(["Maldives"]);
});
test("every suggested reply leads to an answer, not to a dead end", () => {
  const seen = new Set<string>();
  const walk = (said: string[], depth: number) => {
    const r = ask(...said);
    expect(r.text, said.join(" > ")).not.toMatch(/didn't catch|no tour/);
    if (depth) for (const c of r.chips ?? []) { const key = [...said, c].join(">"); if (!seen.has(key)) { seen.add(key); walk([...said, c], depth - 1); } }
  };
  for (const first of ["hi", "Goa under ₹15,000", "Trips abroad", "How do I pay?", "Find a branch"]) walk([first], 3);
  expect(seen.size).toBeGreaterThan(40);
});
test("questions get the right subject", () => {
  for (const [q, has] of [["can I get a refund", "fee"], ["how do i pay", "25%"], ["is food included in kerala", "Breakfast"], ["do I need a visa for dubai", "Visas"], ["I want to talk to a person", "team"], ["hotel in srinagar", "hotels in"], ["address in Howrah", "Laxmi Narayan"], ["any puja offers", "reduced"], ["Can I book?", "can't take bookings"], ["who are you", "a bot"], ["qwzx", "didn't catch"]] as const) expect(ask(q).text, q).toContain(has);
  expect(ask("do I need a visa for dubai").tours![0]!.title).toBe("Dubai");
  expect(ask("2 male travellers in 2026").tours).toBeUndefined();
});

test("gifts are only promised while there is one", () => {
  expect(ask("do I get a trolley bag").text).toContain("no gift offer running");
  expect(answer([{ role: "user", text: "any free gift?" }], { ...facts, gift: { title: "Goodbye Offer", name: "Trolley bag", rule: "First 20 confirmed bookings", left: 7 } }).text).toContain("a free trolley bag. First 20 confirmed bookings, 7 left.");
});
