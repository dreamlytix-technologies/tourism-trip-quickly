import { expect, it } from "vitest";
import { endsOn, paymentPlan, tripState } from "@/lib/trip";

it("works out the last day", () => expect([endsOn("2026-10-18", 9), endsOn("2026-12-30", 3), endsOn("2027-02-28", 1)]).toEqual(["2026-10-26", "2027-01-01", "2027-02-28"]));
it("says what a booking means today", () => {
  const b = { departOn: "2026-10-18", days: 9 }, on = (status: "requested" | "confirmed" | "cancelled", today: string) => tripState({ ...b, status }, today);
  expect(["2026-10-17", "2026-10-18", "2026-10-26", "2026-10-27"].map((d) => on("confirmed", d))).toEqual(["ready", "now", "now", "done"]);
  expect([on("requested", "2026-10-18"), on("requested", "2026-10-19"), on("cancelled", "2026-01-01")]).toEqual(["asked", "missed", "cancelled"]);
});
it("turns payment terms into dates and amounts that add up", () => {
  expect(paymentPlan("standard", 2998000, "2027-06-30", "2026-12-26")).toEqual([
    { when: "When you book", on: null, paise: 749500 }, { when: "60 days before", on: "2027-05-01", paise: 749500 }, { when: "30 days before", on: "2027-05-31", paise: 749500 }, { when: "7 days before", on: "2027-06-23", paise: 749500 }]);
  // Booked 20 days ahead: the 60 and 30 day parts are due with the booking.
  expect(paymentPlan("standard", 2998000, "2027-01-15", "2026-12-26").map((p) => [p.when, p.paise])).toEqual([["When you book", 2248500], ["7 days before", 749500]]);
  expect(paymentPlan("half", 1000100, "2027-01-15", "2026-12-26").map((p) => [p.when, p.on, p.paise])).toEqual([["When you book", null, 500000], ["On the tour", null, 500100]]);
  for (const t of ["standard", "half", "half-30"] as const) for (const total of [1499000, 3333300, 100]) expect(paymentPlan(t, total, "2027-03-01", "2026-12-26").reduce((n, p) => n + p.paise, 0)).toBe(total);
});
