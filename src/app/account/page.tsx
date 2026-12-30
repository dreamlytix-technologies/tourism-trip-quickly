import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Prime } from "@/components/offers/prime";
import { Header } from "@/components/shell/header";
import { ArrowUpRight, Check } from "@/components/shell/icons";
import { MyBooking } from "@/components/tour/my-booking";
import { db } from "@/db/client";
import { bookingNumber, bookingsOf } from "@/lib/booking";
import { todayInIndia } from "@/lib/dates";
import { prizesOf } from "@/lib/admin/winners";
import { getBranches, getTour } from "@/lib/queries";
import { showPhone } from "@/lib/site";
import { tint } from "@/lib/tints";
import { currentTraveller } from "@/lib/traveller";
import { tripState } from "@/lib/trip";
import { logOut } from "./actions";

export const metadata: Metadata = { title: "My bookings", robots: { index: false } };
export default async function Account({ searchParams }: PageProps<"/account">) {
  const who = await currentTraveller();
  if (!who) redirect("/?login=in");
  const list = await bookingsOf(db(), who.id), booked = Number((await searchParams).booked), fresh = list.find((b) => b.id === booked && b.status === "requested");
  const today = todayInIndia(), slugs = [...new Set(list.map((b) => b.tourSlug))], [branches, prizes] = await Promise.all([getBranches(), prizesOf(db(), list.map((b) => b.id))]);
  const tours = new Map(await Promise.all(slugs.map(async (slug) => [slug, await getTour(slug)] as const)));
  const is = (b: (typeof list)[number], ...states: ReturnType<typeof tripState>[]) => states.includes(tripState(b, today));
  // The next trip comes first; finished ones run from the latest back.
  const groups = [
    ["Upcoming trips", list.filter((b) => is(b, "asked", "ready", "now")).sort((a, b) => a.departOn.localeCompare(b.departOn))],
    ["Past trips", list.filter((b) => is(b, "done")).sort((a, b) => b.departOn.localeCompare(a.departOn))],
    ["Not going ahead", list.filter((b) => is(b, "cancelled", "missed"))],
  ] as const;
  return (
    <>
      <Header />
      <main id="main" className="wrap max-w-5xl py-10 md:py-14">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-0"><h1 className="display text-4xl md:text-5xl">My bookings</h1><p className="mt-2 text-haze">{[who.name, who.phone && showPhone(who.phone)].filter(Boolean).join(", ")}</p></div>
          <form action={logOut}><button className="btn btn-line">Log out</button></form>
        </div>
        {fresh && (
          <div role="status" style={tint("leaf")} className="tile mt-7 flex items-start gap-3 rounded-2xl p-5">
            <Check className="mt-1 size-6 shrink-0" /><div><p className="display text-2xl">Booking sent</p><p className="mt-1">Your booking number is {bookingNumber(fresh.id)}. We will call you on {fresh.phone} to confirm it. You pay nothing until then.</p></div>
          </div>
        )}
        {!list.length ? (
          <div className="bento mt-8 rounded-3xl p-7"><p className="text-lg">You have no bookings yet.</p><div className="mt-5 flex flex-wrap gap-3"><Link href="/domestic" className="btn btn-main">Domestic tours</Link><Link href="/international" className="btn btn-line">International tours</Link></div></div>
        ) : (
          groups.map(([title, items]) => items.length > 0 && (
            <section key={title} className="mt-9">
              <h2 className="display mb-4 text-2xl md:text-3xl">{title}</h2>
              <ul className="grid grid-cols-1 gap-4">{items.map((b) => <MyBooking key={b.id} booking={b} tour={tours.get(b.tourSlug) ?? null} branches={branches} prizes={prizes.filter((w) => w.bookingId === b.id)} today={today} />)}</ul>
            </section>
          ))
        )}
        <section aria-labelledby="prime" className="mt-9"><Prime done={list.filter((b) => is(b, "done")).length} /></section>
        {list.length > 0 && <Link href="/domestic" className="btn btn-main mt-7">Find another tour<ArrowUpRight /></Link>}
      </main>
    </>
  );
}
