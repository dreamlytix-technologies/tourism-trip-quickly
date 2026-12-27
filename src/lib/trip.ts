import type { BookingStatus } from "./booking";
import { TERMS, type TermsKey } from "./terms";

const shift = (iso: string, days: number) => new Date(Date.parse(`${iso}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);
/** The last day of a trip. A 1-day trip ends the day it starts. */
export const endsOn = (start: string, days: number) => shift(start, Math.max(1, days) - 1);

export const TRIP_STATE = { asked: "Waiting for us to confirm", ready: "Confirmed", now: "On this trip now", done: "Completed", missed: "Not confirmed", cancelled: "Cancelled" } as const;
/** What a booking means today. Staff only set the status; the rest follows from the dates. */
export function tripState(b: { status: BookingStatus; departOn: string; days: number }, today: string): keyof typeof TRIP_STATE {
  if (b.status === "cancelled") return "cancelled";
  if (b.status === "requested") return b.departOn < today ? "missed" : "asked";
  return endsOn(b.departOn, b.days) < today ? "done" : b.departOn <= today ? "now" : "ready";
}

/** The tour's payment terms as amounts and dates. A part whose date had passed when they booked is due with the booking. */
export function paymentPlan(terms: TermsKey, totalPaise: number, start: string, bookedOn: string): { when: string; on: string | null; paise: number }[] {
  const parts = TERMS[terms].payment, out: { when: string; on: string | null; paise: number }[] = [];
  let left = totalPaise;
  parts.forEach((p, i) => {
    const before = /^(\d+) days before$/.exec(p.when), on = before ? shift(start, -Number(before[1])) : null;
    const paise = i === parts.length - 1 ? left : Math.floor((totalPaise * parseInt(p.pay, 10)) / 10_000) * 100; // Whole rupees; the last part takes what is over.
    left -= paise;
    if (on && on <= bookedOn && out[0]) out[0].paise += paise; else out.push({ when: p.when, on, paise });
  });
  return out;
}
