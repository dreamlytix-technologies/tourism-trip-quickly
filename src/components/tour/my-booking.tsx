import Image from "next/image";
import Link from "next/link";
import { cancelBooking } from "@/app/account/actions";
import { AdminForm } from "@/components/admin/form";
import { ArrowUpRight, Check, GiftBox, Phone, Trophy } from "@/components/shell/icons";
import type { prizesOf } from "@/lib/admin/winners";
import { bookingNumber, type bookingsOf } from "@/lib/booking";
import { longDate, todayInIndia } from "@/lib/dates";
import { plural, rupees } from "@/lib/format";
import type { getBranches, Tour } from "@/lib/queries";
import { showPhone, SITE, tel } from "@/lib/site";
import { tint } from "@/lib/tints";
import { endsOn, paymentPlan, TRIP_STATE, tripState } from "@/lib/trip";
import { howItStarts } from "./price";

const COLOR = { asked: "marigold", ready: "leaf", now: "teal", done: "sky", missed: "coral", cancelled: "coral" } as const;
const NEXT = {
  asked: "We will call you to confirm the date, seats and price. You pay nothing until then.", ready: "Your places are booked. Carry a photo ID for everyone travelling.",
  now: "Have a good trip. Call us any time if you need help.", done: "We hope you enjoyed it.", missed: "The date passed before we confirmed this booking. Please call us to choose another.", cancelled: "This booking is cancelled.",
} as const;
type Booking = Awaited<ReturnType<typeof bookingsOf>>[number];

/** One booking on the My bookings page. `tour` is the tour as it is on the site today, or null if it is no longer sold. */
export function MyBooking({ booking: b, tour, branches, prizes, today }: { booking: Booking; tour: Tour | null; branches: Awaited<ReturnType<typeof getBranches>>; prizes: Awaited<ReturnType<typeof prizesOf>>; today: string }) {
  const state = tripState(b, today), number = bookingNumber(b.id), bookedOn = todayInIndia(b.createdAt), live = state === "asked" || state === "ready" || state === "now";
  const total = b.pricePaise === null ? null : b.pricePaise * b.travellers, office = branches.find((x) => x.name === b.branch)?.phones[0]?.number ?? SITE.phone;
  const facts: [string, React.ReactNode, React.ReactNode?][] = [
    [b.dateOpen || b.status === "confirmed" ? "Starts" : "Date you asked for", longDate(b.departOn)],
    ["Ends", longDate(endsOn(b.departOn, b.days)), tour?.days === b.days ? `${plural(b.days, "day")}, ${plural(tour.nights, "night")}` : plural(b.days, "day")],
    ["Travellers", b.travellers, b.name],
    ["Price", total === null ? "We will tell you" : rupees(total), b.pricePaise !== null && b.travellers > 1 && `${rupees(b.pricePaise)} each`],
    ["Booking number", number, `Booked ${longDate(bookedOn)}`],
    [b.branch ? "Your branch" : "Our office", b.branch ?? "Kolkata", <a key="p" href={tel(office)} className="link">{showPhone(office)}</a>],
  ];
  const plan = tour && total !== null && (state === "asked" || state === "ready") ? paymentPlan(tour.terms, total, b.departOn, bookedOn) : null;
  return (
    <li style={tint(COLOR[state])} className="bento overflow-hidden rounded-2xl sm:grid sm:grid-cols-[12rem_1fr] lg:grid-cols-[15rem_1fr]">
      <div className="relative min-h-36 bg-(--tint)/35">{tour?.image && <Image src={tour.image} alt="" fill sizes="(min-width: 64rem) 15rem, (min-width: 40rem) 12rem, 100vw" className="object-cover" />}</div>
      <div className="min-w-0 p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <h3 className="display text-2xl">{tour ? <Link href={`/tours/${tour.slug}`} className="hover:underline">{b.tourTitle}</Link> : b.tourTitle}</h3>
          <span className="rounded-full bg-(--tint) px-3 py-1 text-sm font-semibold text-ink">{TRIP_STATE[state]}</span>
        </div>
        <p className="mt-1.5 text-haze">{NEXT[state]}</p>
        {state !== "cancelled" && prizes.map((w) => {
          const Icon = w.kind === "gift" ? GiftBox : Trophy;
          return (
            <p key={w.id} style={tint("marigold")} className="tile mt-4 flex items-start gap-3 rounded-xl p-3.5">
              <Icon className="mt-0.5 size-6 shrink-0" /><span className="min-w-0 break-words"><strong className="font-semibold">{w.kind === "gift" ? "Your gift" : "You won the lucky draw"}: {w.prize}</strong><span className="block text-sm">{w.givenAt ? `Given to you on ${longDate(todayInIndia(w.givenAt))}.` : w.kind === "gift" ? `Ask for it at ${b.branch ? `the ${b.branch} branch` : "our office"}. Carry your booking number.` : "We will call you about it."}</span></span>
            </p>
          );
        })}
        <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-4 lg:grid-cols-3">
          {facts.map(([k, v, more]) => <div key={k} className="min-w-0"><dt className="text-sm text-haze">{k}</dt><dd className="break-words"><span className="font-semibold tabular-nums">{v}</span>{more && <span className="block text-sm text-haze">{more}</span>}</dd></div>)}
        </dl>
        {(tour || b.message) && (
          <details className="group mt-5 border-t border-line pt-4">
            <summary className="link w-fit cursor-pointer font-semibold">{plan ? "Route, payments and what is included" : "Route and what is included"}</summary>
            <div className="mt-4 grid gap-5">
              {tour && <div><h4 className="font-semibold">Route</h4><p className="mt-1">{tour.stops.join(", ")}</p><p className="mt-0.5 text-sm text-haze">{howItStarts(tour)}</p></div>}
              {plan && (
                <div>
                  <h4 className="font-semibold">When you pay</h4>
                  <ul className="mt-1 max-w-md">{plan.map((p) => <li key={p.when} className="flex justify-between gap-4 border-b border-line py-2 last:border-b-0"><span>{p.on ? <>By {longDate(p.on)} <span className="text-sm text-haze">({p.when})</span></> : p.when === "When you book" ? (state === "asked" ? "When we confirm" : "At booking") : p.when}</span><strong className="font-semibold tabular-nums">{rupees(p.paise)}</strong></li>)}</ul>
                  <p className="mt-1.5 text-sm text-haze">The usual plan for this tour. This page does not show what you have already paid: ask your branch. <Link href={`/tours/${tour!.slug}#terms`} className="link">Payment and cancellation terms</Link></p>
                </div>
              )}
              {tour && tour.included.length > 0 && <div><h4 className="font-semibold">Included</h4><ul className="mt-2 grid gap-x-6 gap-y-2 lg:grid-cols-2">{tour.included.map((x, i) => <li key={i} className="flex items-start gap-2 text-[0.96875rem]"><Check className="mt-0.5 size-5 shrink-0 text-ion" />{x}</li>)}</ul></div>}
              {b.message && <div><h4 className="font-semibold">Your note to us</h4><p className="mt-1 break-words whitespace-pre-line">{b.message}</p></div>}
            </div>
          </details>
        )}
        <div className="mt-5 flex flex-wrap items-start gap-2.5 empty:hidden">
          {live && tour && <Link href={`/tours/${tour.slug}#plan`} className="btn btn-line min-h-10 px-4 text-sm">Day by day plan<ArrowUpRight /></Link>}
          {live && <a href={tel(office)} className="btn btn-line min-h-10 px-4 text-sm"><Phone />Call us</a>}
          {b.status === "requested" && live && <AdminForm action={cancelBooking.bind(null, b.id)} plain confirm={`Cancel your ${b.tourTitle} booking?`}><button className="btn btn-line min-h-10 px-4 text-sm">Cancel booking</button></AdminForm>}
        </div>
      </div>
    </li>
  );
}
