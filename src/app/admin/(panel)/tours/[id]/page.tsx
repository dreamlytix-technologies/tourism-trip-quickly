import { asc, eq } from "drizzle-orm";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AdminForm, Field, Tick } from "@/components/admin/form";
import { DayPlan, GroupPrices, Photos } from "@/components/admin/lists";
import { Badge, Card, Title } from "@/components/admin/parts";
import { db } from "@/db/client";
import { category, departure, tour } from "@/db/schema";
import { pageFor } from "@/lib/admin/access";
import { fromPaise } from "@/lib/admin/fields";
import { missing, MODE_NAMES, REGION_NAMES, STATUS_NAMES, TERM_NAMES } from "@/lib/admin/tours";
import { longDate, todayInIndia } from "@/lib/dates";
import { departureAdd, departureSave, tourDetails, tourPrices, tourStatus } from "../../../actions";

export const metadata: Metadata = { title: "Edit tour" };
export default async function EditTour({ params }: PageProps<"/admin/tours/[id]">) {
  await pageFor("admin");
  const { id: raw } = await params, id = /^\d{1,9}$/.test(raw) ? Number(raw) : 0;
  const [[t], dates, kinds] = await Promise.all([
    db().select().from(tour).where(eq(tour.id, id)), db().select().from(departure).where(eq(departure.tourId, id)).orderBy(asc(departure.date)), db().select().from(category).orderBy(asc(category.sort), asc(category.name)),
  ]);
  if (!t) notFound();
  const today = todayInIndia(), gaps = missing(t), version = <input type="hidden" name="version" value={t.updatedAt.toISOString()} />;
  const coming = dates.filter((d) => d.date >= today), gone = dates.length - coming.length;
  return (
    <>
      <Title back={["/admin/tours", "All tours"]} action={<Badge tone={t.status === "published" ? "good" : t.status === "draft" ? "wait" : "off"}>{STATUS_NAMES[t.status]}</Badge>}>{t.title}, {t.days} days</Title>
      <div className="grid gap-6">
        <Card title="Visibility" id="visibility" note={t.status === "published" ? <a href={`/tours/${t.slug}`} target="_blank" className="link">See it on the website</a> : gaps.length ? `Before it can be on the site it needs ${gaps.join(" and ")}.` : "Ready to go on the site."}>
          <AdminForm action={tourStatus.bind(null, id)} plain className="grid gap-3">
            <div className="flex flex-wrap gap-2">
              {t.status !== "published" && <button name="status" value="published" className="btn btn-main" disabled={gaps.length > 0}>Put on the site</button>}
              {t.status !== "draft" && <button name="status" value="draft" className="btn btn-line">{t.status === "published" ? "Take off the site" : "Move back to drafts"}</button>}
              {t.status !== "archived" && <button name="status" value="archived" className="btn btn-line">Archive</button>}
            </div>
          </AdminForm>
        </Card>

        <Card title="Price per person" id="price">
          <AdminForm action={tourPrices.bind(null, id)} submit="Save prices">
            {version}
            <div className="grid gap-4 sm:grid-cols-2"><Field name="listPaise" label="Usual price, ₹" hint="shown crossed out" inputMode="decimal" defaultValue={fromPaise(t.listPaise || null)} /><Field name="salePaise" label="Selling price, ₹" inputMode="decimal" defaultValue={fromPaise(t.salePaise || null)} /></div>
            <GroupPrices prices={t.groupPrices.map((g) => ({ people: String(g.people), price: fromPaise(g.paise) }))} />
          </AdminForm>
        </Card>

        <Card title="Departures" id="departures" note={`Past dates leave the site by themselves.${gone ? ` ${gone} past.` : ""}`}>
          <ul className="grid gap-3 empty:hidden">
            {coming.map((d) => (
              <li key={d.id} className="rounded-xl border border-line p-3">
                <p className="mb-2 font-semibold">{longDate(d.date)}</p>
                <AdminForm action={departureSave.bind(null, id, d.id)} plain className="flex flex-wrap items-end gap-3 [&>*:last-child]:w-full">
                  <Field name="seatsTotal" label="Seats" optional inputMode="numeric" defaultValue={d.seatsTotal?.toString() ?? ""} className="w-36" />
                  <Field name="pricePaise" label="Own price, ₹" optional inputMode="decimal" defaultValue={fromPaise(d.pricePaise)} className="w-44" />
                  <Tick name="open" label="Show on the site" on={d.open} />
                  <button className="btn btn-line">Save<span className="sr-only"> {longDate(d.date)}</span></button>
                  <button name="remove" value="1" className="btn btn-line text-bad">Remove<span className="sr-only"> {longDate(d.date)}</span></button>
                </AdminForm>
              </li>
            ))}
          </ul>
          <h3 className="mt-5 mb-3 font-semibold">Add a date</h3>
          <AdminForm action={departureAdd.bind(null, id)} clear plain className="flex flex-wrap items-end gap-3 [&>*:last-child]:w-full">
            <Field name="date" label="Date" type="date" min={today} className="w-44" /><Field name="seatsTotal" label="Seats" optional inputMode="numeric" className="w-36" />
            <Field name="pricePaise" label="Own price, ₹" optional inputMode="decimal" className="w-44" />
            <button className="btn btn-main">Add date</button>
          </AdminForm>
        </Card>

        <Card title="Details" id="details">
          <AdminForm action={tourDetails.bind(null, id)} submit="Save details" className="mt-3 grid gap-5">
            {version}
            <div className="grid gap-4 sm:grid-cols-2">
              <Field name="title" label="Title" className="sm:col-span-2" maxLength={80} defaultValue={t.title} />
              <Field name="region" label="Region" defaultValue={t.region} choices={Object.entries(REGION_NAMES)} /><Field name="mode" label="Travel" defaultValue={t.mode} choices={Object.entries(MODE_NAMES)} />
              <Field name="days" label="Days" inputMode="numeric" defaultValue={String(t.days)} /><Field name="nights" label="Nights" inputMode="numeric" defaultValue={String(t.nights)} />
              <Field name="hub" label="Main place" defaultValue={t.hub} /><Field name="featured" label="Position in lists" optional hint="0 comes first" inputMode="numeric" defaultValue={t.featured?.toString() ?? ""} />
            </div>
            <Photos name="image" label="Main photo" hint="wide photos look best" photos={t.image ? [t.image] : []} />
            <fieldset><legend className="mb-2 text-sm font-semibold">Kinds of trip</legend><div className="flex flex-wrap gap-2">{kinds.map((c) => <Tick key={c.slug} name="categories" value={c.slug} label={c.name} on={t.categories.includes(c.slug)} />)}</div></fieldset>
            <Field name="stops" label="Stops" hint="in order, one on each line" rows={6} defaultValue={t.stops.map((s) => s.name).join("\n")} />
            <DayPlan days={t.itinerary.map((d) => d.text)} />
            <div className="grid gap-4 sm:grid-cols-2"><Field name="included" label="Included" hint="one on each line" rows={8} defaultValue={t.included.join("\n")} /><Field name="excluded" label="Not included" hint="one on each line" rows={8} defaultValue={t.excluded.join("\n")} /></div>
            <Field name="terms" label="Payment and cancellation" defaultValue={t.terms} choices={Object.entries(TERM_NAMES)} />
            <Tick name="peakNote" label="Say that prices are higher in peak season" on={t.peakNote} />
          </AdminForm>
        </Card>
      </div>
    </>
  );
}
