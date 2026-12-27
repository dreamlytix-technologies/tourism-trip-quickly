import Image from "next/image";
import Link from "next/link";
import { tripStaffSave } from "@/app/admin/actions";
import { Mail, Phone, Pin, User } from "@/components/shell/icons";
import { TRIP_LISTS, type listTrips, type tripPeople, type TripList } from "@/lib/admin/trips";
import { bookingNumber } from "@/lib/booking";
import { longDate } from "@/lib/dates";
import { plural, rupees } from "@/lib/format";
import { realEmail } from "@/lib/otp";
import { showPhone } from "@/lib/site";
import { tint } from "@/lib/tints";
import { AdminForm, Field } from "./form";
import { Card, Contact, DataTable, Message, None, Tabs } from "./parts";

const COLOR = { now: "teal", coming: "marigold", past: "sky", all: "violet" } as const;
const NONE = { now: "No trip is running today.", coming: "No trip is coming up. Trips appear here once a booking is confirmed.", past: "No trip has finished yet." };
const between = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86_400_000);

/** The lists on the Tours page. `all`, the tours themselves, is only given to an admin. */
export const TripTabs = ({ on, counts, all }: { on: TripList | "all"; counts: Record<TripList, number>; all?: number }) => (
  <Tabs label="Tour lists" items={([...(all === undefined ? [] : [["all", "All tours", all]]), ...Object.entries(TRIP_LISTS).map(([k, name]) => [k, name, counts[k as TripList]])] as [keyof typeof COLOR, string, number][])
    .map(([k, name, count]) => ({ href: k === "all" ? "/admin/tours" : `/admin/tours?show=${k}`, name, count, color: COLOR[k], on: k === on }))} />
);

type Trip = Awaited<ReturnType<typeof listTrips>>["trips"][number];
type People = Awaited<ReturnType<typeof tripPeople>>;
const COLUMNS = ["Traveller", "Booking & branch", "People & price", "Message", "Office Staff note"] as const;

/** Who looks after the trip and how to reach them. `people`, for choosing someone, is only given to an admin. */
function InCharge({ trip: t, people }: { trip: Trip; people?: People }) {
  const s = t.staff, email = s && realEmail(s.email), name = `${t.title}, ${longDate(t.start)}`;
  return (
    <div className="border-line bg-(--tint)/15 p-4 max-lg:border-t sm:p-5 lg:border-l">
      <h3 className="text-sm text-haze">Office Staff in charge</h3>
      {s ? (
        <div className="mt-1.5 flex gap-3">
          <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-full bg-(--tint) text-lg text-ink"><User /></span>
          <div className="min-w-0 text-sm">
            <strong className="block text-base leading-snug font-semibold break-words">{s.name}</strong>
            <span className="flex items-center gap-1.5"><Pin className="shrink-0" />{[s.branch ?? (s.role === "admin" ? null : "No branch yet"), s.role === "admin" ? "Admin" : "Office Staff"].filter(Boolean).join(", ")}</span>
            {s.phone && <a href={`tel:+${s.phone}`} className="mt-0.5 flex w-fit items-center gap-1.5"><Phone className="shrink-0" /><span className="link">{showPhone(s.phone)}</span></a>}
            {email && <span className="mt-0.5 flex items-center gap-1.5"><Mail className="shrink-0" /><span className="[overflow-wrap:anywhere]">{email}</span></span>}
            {s.off && <span className="mt-0.5 block font-medium text-bad">This account is switched off.</span>}
          </div>
        </div>
      ) : <p className="mt-1 font-semibold">Nobody yet</p>}
      {people && (
        <details className="mt-3"><summary className="link w-fit cursor-pointer text-sm font-semibold">{s ? "Change Office Staff" : "Choose Office Staff"}<span className="sr-only"> for {name}</span></summary>
          <AdminForm action={tripStaffSave.bind(null, t.tourId, t.start)} submit="Save" plain className="mt-2 grid gap-2 [&_label]:sr-only">
            <Field key={s?.id} name="staff" label={`Office Staff in charge of ${name}`} defaultValue={people.some((p) => p.id === s?.id) ? s!.id : ""} choices={[["", "Nobody"], ...people.map((p): [string, string] => [p.id, p.branch ? `${p.name}, ${p.branch}` : p.name])]} />
          </AdminForm>
        </details>
      )}
    </div>
  );
}

export function Trips({ list, show, today, people }: { list: Awaited<ReturnType<typeof listTrips>>; show: TripList; today: string; people?: People }) {
  const to = (page: number) => `/admin/tours?show=${show}&page=${page}`;
  if (!list.trips.length) return <Card><p>{NONE[show]}</p></Card>;
  return (
    <>
      <ul className="grid gap-5">
        {list.trips.map((t) => (
          <li key={`${t.tourId} ${t.start} ${t.days}`} style={tint(COLOR[show])} className="overflow-hidden rounded-2xl border border-line bg-abyss shadow-(--shadow-card)">
            <div className="sm:grid sm:grid-cols-[11rem_1fr] lg:grid-cols-[11rem_1fr_19rem]">
              <div className="relative min-h-32 bg-(--tint)/35 sm:max-lg:row-span-2">{t.image && <Image src={t.image} alt="" fill sizes="(min-width: 40rem) 11rem, 100vw" className="object-cover" />}</div>
              <div className="min-w-0 p-4 sm:p-5">
                <span className="inline-block rounded-full bg-(--tint) px-3 py-0.5 text-sm font-semibold text-ink">{show === "now" ? `Day ${between(t.start, today) + 1} of ${t.days}` : show === "coming" ? `Starts in ${plural(between(today, t.start), "day")}` : "Completed"}</span>
                <h2 className="mt-2 text-lg leading-snug font-semibold break-words">{t.title}, {plural(t.days, "day")}</h2>
                <p className="mt-1">{longDate(t.start)} to {longDate(t.end)}</p>
                <p className="text-sm text-haze">{t.travellers ? `${plural(t.travellers, "traveller")} in ${plural(t.bookings.length, "booking")}` : "Nobody is confirmed yet"}</p>
              </div>
              <InCharge trip={t} people={people} />
            </div>
            {t.bookings.length > 0 && (
              <div className="border-t border-line">
                <DataTable flat label={`People on ${t.title}, ${longDate(t.start)}`} columns={COLUMNS} rows={t.bookings.map((b) => ({
                  id: b.id, color: COLOR[show],
                  cells: {
                    Traveller: <Contact name={b.name} phone={b.phone} email={b.email} />,
                    "Booking & branch": <><span className="block whitespace-nowrap">{bookingNumber(b.id)}</span>{b.branch ? <strong className="font-semibold break-words">{b.branch}</strong> : <None>No branch chosen</None>}</>,
                    "People & price": <><strong className="block font-semibold whitespace-nowrap">{plural(b.travellers, "person", "people")}</strong><span className="text-haze tabular-nums">{b.pricePaise === null ? "Price not set" : rupees(b.pricePaise * b.travellers)}</span></>,
                    Message: <Message>{b.message}</Message>,
                    "Office Staff note": <Message>{b.note}</Message>,
                  },
                }))} />
              </div>
            )}
          </li>
        ))}
      </ul>
      {list.pages > 1 && <nav aria-label="Pages" className="mt-6 flex items-center gap-3">{list.page > 1 && <Link className="btn btn-line" href={to(list.page - 1)}>Back</Link>}<span className="text-sm">Page {list.page} of {list.pages}</span>{list.page < list.pages && <Link className="btn btn-line" href={to(list.page + 1)}>More</Link>}</nav>}
    </>
  );
}
