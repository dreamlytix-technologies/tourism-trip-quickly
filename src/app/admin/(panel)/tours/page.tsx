import { asc, gte } from "drizzle-orm";
import type { Metadata } from "next";
import { FormPopup, PopupButton } from "@/components/admin/form-popup";
import { NEW_TOUR_NOTE, NewTourForm } from "@/components/admin/new-tour";
import { Badge, Cards, ItemCard, Title } from "@/components/admin/parts";
import { Trips, TripTabs } from "@/components/admin/trips";
import { db } from "@/db/client";
import { departure, tour } from "@/db/schema";
import { pageFor } from "@/lib/admin/access";
import { STATUS_NAMES } from "@/lib/admin/tours";
import { isTripList, listTrips, tripPeople } from "@/lib/admin/trips";
import { isAdmin } from "@/lib/admin/types";
import { todayInIndia } from "@/lib/dates";
import { plural, rupees } from "@/lib/format";

export const metadata: Metadata = { title: "Tours" };
const TONES = { published: "good", draft: "wait", archived: "off" } as const;
export default async function Tours({ searchParams }: PageProps<"/admin/tours">) {
  const admin = isAdmin(await pageFor()), today = todayInIndia(), p = await searchParams, show = isTripList(p.show) ? p.show : admin ? null : "now";
  const trips = await listTrips(db(), { show: show ?? "now", page: Math.min(10_000, Number(p.page) || 1) }, today);
  // Staff see the trips. The tours themselves, with their plans and prices, are for admins.
  if (show) return (
    <>
      <Title note={trips.counts.now ? `${plural(trips.counts.now, "trip is", "trips are")} running today.` : "No trip is running today."}
        tabs={<TripTabs on={show} counts={trips.counts} all={admin ? await db().$count(tour) : undefined} />}>Tours</Title>
      <Trips list={trips} show={show} today={today} people={admin ? await tripPeople(db()) : undefined} />
    </>
  );
  const [all, dates] = await Promise.all([db().select().from(tour).orderBy(asc(tour.title), asc(tour.days)), db().select({ id: departure.tourId, open: departure.open }).from(departure).where(gte(departure.date, today))]);
  return (
    <>
      <Title action={<PopupButton id="tour" className="btn btn-main">Add a tour</PopupButton>} note={`${all.filter((t) => t.status === "published").length} on the site, ${plural(all.filter((t) => t.status === "draft").length, "draft")}`}
        tabs={<TripTabs on="all" counts={trips.counts} all={all.length} />}>Tours</Title>
      <FormPopup id="tour" title="Add a tour" note={NEW_TOUR_NOTE} wide><NewTourForm /></FormPopup>
      <Cards photos>
        {all.map((t) => {
          const n = dates.filter((d) => d.id === t.id && d.open).length;
          return <ItemCard key={t.id} href={`/admin/tours/${t.id}`} title={t.title} photo={t.image} badge={<Badge tone={TONES[t.status]}>{STATUS_NAMES[t.status]}</Badge>}
            note={`${plural(t.days, "day")}, ${n ? plural(n, "open date") : "no dates"}`} foot={t.salePaise ? rupees(t.salePaise) : "No price"} />;
        })}
      </Cards>
    </>
  );
}
