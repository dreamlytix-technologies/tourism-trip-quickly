import type { Metadata } from "next";
import Link from "next/link";
import { Badge, Card, Contact, DataTable, Message, None, RowForm, Tabs, Title, When } from "@/components/admin/parts";
import { db } from "@/db/client";
import { pageFor } from "@/lib/admin/access";
import { isBookingStatus, listBookings, STATUS_NAME } from "@/lib/admin/bookings";
import { prizesOf } from "@/lib/admin/winners";
import { bookingNumber } from "@/lib/booking";
import { longDate } from "@/lib/dates";
import { plural, rupees } from "@/lib/format";
import { bookingSave } from "../../actions";

export const metadata: Metadata = { title: "Bookings" };
const COLOR = { requested: "coral", confirmed: "leaf", cancelled: "marigold" } as const;
const COLUMNS = ["Booking & branch", "Traveller", "Tour", "Date & price", "Message"] as const;
/** Where a booking can go from each list. The traveller sees the new status. Reopening is there for a wrong press. */
const NEXT = { requested: [["confirmed", "Confirm", "go"], ["cancelled", "Cancel booking", "stop"]], confirmed: [["cancelled", "Cancel booking", "stop"]], cancelled: [["requested", "Reopen", "back"]] } as const;
export default async function Bookings({ searchParams }: PageProps<"/admin/bookings">) {
  await pageFor();
  const p = await searchParams, status = isBookingStatus(p.status) ? p.status : "requested";
  const list = await listBookings(db(), { status, page: Math.min(10_000, Number(p.page) || 1) });
  const prizes = await prizesOf(db(), list.rows.map((b) => b.id));
  const to = (page: number) => `/admin/bookings?${new URLSearchParams({ status, page: String(page) })}`;
  return (
    <>
      <Title note={list.counts.requested ? `${plural(list.counts.requested, "booking is", "bookings are")} waiting to be confirmed.` : "No booking is waiting to be confirmed."}
        tabs={<Tabs label="Booking lists" items={Object.entries(STATUS_NAME).map(([k, name]) => ({ href: `/admin/bookings?status=${k}`, name, count: list.counts[k as keyof typeof STATUS_NAME] ?? 0, color: COLOR[k as keyof typeof COLOR], on: k === status }))} />}>Bookings</Title>
      {!list.rows.length && <Card><p>{status === "requested" ? "Nothing to confirm. Bookings appear here as soon as a traveller sends one." : `Nothing in ${STATUS_NAME[status]}.`}</p></Card>}
      {list.rows.length > 0 && <DataTable label="Bookings table" columns={COLUMNS} rows={list.rows.map((b) => {
        const n = bookingNumber(b.id);
        return {
          id: b.id, color: COLOR[b.status],
          cells: {
            "Booking & branch": <><strong className="font-semibold whitespace-nowrap">{n}</strong><span className="block text-haze"><When at={b.createdAt} /></span><span className="block">{b.branch ? <strong className="font-semibold break-words">{b.branch}</strong> : <None>No branch chosen</None>}</span></>,
            Traveller: <Contact name={b.name} phone={b.phone} email={b.email} />,
            Tour: <><strong className="font-semibold break-words">{b.tourTitle}</strong><span className="block text-haze">{plural(b.days, "day")}, {plural(b.travellers, "person", "people")}</span>{prizes.filter((w) => w.bookingId === b.id).map((w) => <Link key={w.id} href={`/admin/winners?list=${w.givenAt ? "given" : "waiting"}`} className="mt-1.5 block w-fit rounded-full"><Badge tone={w.givenAt ? "off" : "wait"}>{w.kind === "gift" ? "Gift" : "Lucky draw"}{w.givenAt ? ", given" : " to give"}</Badge></Link>)}</>,
            "Date & price": (
              <>
                <strong className="font-semibold whitespace-nowrap">{longDate(b.departOn)}</strong>{b.dateOpen && <span className="block text-haze">Our departure</span>}
                {b.pricePaise === null ? <span className="mt-1 block">Work out for this group size</span> : <span className="mt-1 block tabular-nums"><strong className="font-semibold">{rupees(b.pricePaise * b.travellers)}</strong><span className="block whitespace-nowrap text-haze">{rupees(b.pricePaise)} each</span></span>}
              </>
            ),
            Message: <Message>{b.message}</Message>,
          },
          form: <RowForm action={bookingSave.bind(null, b.id)} who={`${n}, ${b.name}`} reader="traveller" note={b.note} steps={NEXT[b.status]} />,
        };
      })} />}
      {list.pages > 1 && <nav aria-label="Pages" className="mt-6 flex items-center gap-3">{list.page > 1 && <Link className="btn btn-line" href={to(list.page - 1)}>Newer</Link>}<span className="text-sm">Page {list.page} of {list.pages}</span>{list.page < list.pages && <Link className="btn btn-line" href={to(list.page + 1)}>Older</Link>}</nav>}
    </>
  );
}
