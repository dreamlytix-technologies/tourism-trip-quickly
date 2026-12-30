import { asc } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { AdminForm, Field } from "@/components/admin/form";
import { FormPopup, PopupButton } from "@/components/admin/form-popup";
import { Badge, Card, Contact, DataTable, None, Tabs, Title, When } from "@/components/admin/parts";
import { Check, GiftBox, Trophy } from "@/components/shell/icons";
import { db } from "@/db/client";
import { branch } from "@/db/schema";
import { pageFor } from "@/lib/admin/access";
import { isAdmin } from "@/lib/admin/types";
import { canRemove, listWinners, prizeOffers } from "@/lib/admin/winners";
import { bookingNumber } from "@/lib/booking";
import { longDate, todayInIndia } from "@/lib/dates";
import { plural, rupees } from "@/lib/format";
import { giftRule } from "@/lib/offers";
import { winnerAdd, winnerDraw, winnerGive, winnerRemove } from "../../actions";

export const metadata: Metadata = { title: "Winners" };
const COLUMNS = ["Winner", "Prize", "Booking & branch", "Won on"] as const;
const PLAIN = "min-h-10 rounded-xl border px-4 text-sm font-semibold transition-colors max-md:w-full";
/** One prize in an offer: its picture, what it is, and how far along it is. */
const Prize = ({ icon: Icon, name, rule, done, of, children }: { icon: typeof GiftBox; name: string; rule: string; done: number; of: number | null; children: React.ReactNode }) => (
  <div className="flex gap-3.5">
    <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-(--tint) text-xl text-ink"><Icon /></span>
    <div className="min-w-0 flex-1">
      <p className="font-semibold break-words">{name}</p>
      <p className="text-sm text-haze">{rule}</p>
      {of !== null && <span aria-hidden="true" className="mt-2.5 block h-2 overflow-hidden rounded-full bg-frost/10"><span className="block h-full rounded-full bg-(--tint)" style={{ width: `${Math.min(100, (done / of) * 100)}%` }} /></span>}
      <div className="mt-1.5 text-sm tabular-nums">{children}</div>
    </div>
  </div>
);
export default async function Winners({ searchParams }: PageProps<"/admin/winners">) {
  const who = await pageFor(), admin = isAdmin(who), p = await searchParams, given = p.list === "given", today = todayInIndia();
  const [list, offers, offices] = await Promise.all([listWinners(db(), { given, page: Math.min(10_000, Number(p.page) || 1) }), prizeOffers(db()), db().select({ name: branch.name }).from(branch).orderBy(asc(branch.sort))]);
  const to = (page: number) => `/admin/winners?${new URLSearchParams({ list: given ? "given" : "waiting", page: String(page) })}`;
  const prizes = offers.flatMap((o): [string, string][] => [...(o.gift ? [[`gift:${o.slug}`, `${o.gift.name}, ${o.title}`] as [string, string]] : []), ...(o.draw ? [[`draw:${o.slug}`, `Lucky draw: ${o.draw.prize}, ${o.title}`] as [string, string]] : [])]);
  return (
    <>
      <Title action={admin && prizes.length > 0 && <PopupButton id="winner" className="btn btn-main">Add a winner</PopupButton>} note={list.counts.waiting ? `${plural(list.counts.waiting, "prize is", "prizes are")} waiting to be given.` : "No prize is waiting to be given."}
        tabs={<Tabs label="Winner lists" items={[{ href: "/admin/winners", name: "To give", count: list.counts.waiting, color: "coral", on: !given }, { href: "/admin/winners?list=given", name: "Given", count: list.counts.given, color: "leaf", on: given }]} />}>Winners</Title>
      {!offers.length && <div className="mb-5"><Card><p>No offer has a gift or a lucky draw yet. {admin ? <>Add one under <Link href="/admin/offers" className="link">Offers</Link>.</> : "An admin can add one under Offers."}</p></Card></div>}
      {offers.length > 0 && (
        <ul aria-label="Offers with prizes" className={`mb-5 grid gap-4 ${offers.length > 1 ? "xl:grid-cols-2" : ""}`}>
          {offers.map((o) => (
            <li key={o.slug} className="min-w-0 rounded-2xl border border-line bg-abyss p-4 shadow-(--shadow-card) sm:p-5">
              <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-4">
                <h2 className="display text-xl break-words">{admin ? <Link href={`/admin/offers/${o.id}`} className="hover:underline">{o.title}</Link> : o.title}</h2>
                <p className="text-sm text-haze">{o.startsOn && o.startsOn > today ? `Starts ${longDate(o.startsOn)}` : !o.endsOn ? "No end date" : `${o.endsOn < today ? "Ended" : "Ends"} ${longDate(o.endsOn)}`}</p>
              </div>
              <div className={`grid gap-5 ${o.gift && o.draw ? "md:grid-cols-2" : ""}`}>
                {o.gift && <Prize icon={GiftBox} name={o.gift.name} rule={giftRule(o.gift, rupees)} done={o.won} of={o.gift.places}>{o.won} won, {o.given} given{o.gift.left !== null && <>, <strong className="font-semibold">{o.gift.left} left</strong></>}</Prize>}
                {o.draw && (
                  <Prize icon={Trophy} name={o.draw.prize} rule={`Lucky draw, ${plural(o.draw.places, "winner")}`} done={o.draw.drawn} of={o.draw.places}>
                    <p>{o.draw.drawn} of {o.draw.places} picked, {plural(o.draw.entries, "person", "people")} in the draw</p>
                    {admin && (
                      <AdminForm action={winnerDraw.bind(null, o.slug)} plain className="mt-2.5 grid gap-2"
                        confirm={`Pick one winner at random out of ${plural(o.draw.entries, "person", "people")}?${o.endsOn && o.endsOn >= today ? ` The offer runs until ${longDate(o.endsOn)}, so anyone who books after this misses this pick.` : ""}`}>
                        {o.draw.drawn < o.draw.places && o.draw.entries > 0 && <button className="btn btn-line justify-self-start">Draw a winner<span className="sr-only"> of {o.draw.prize}</span></button>}
                      </AdminForm>
                    )}
                  </Prize>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
      {!list.rows.length && <Card><p>{given ? "Nothing has been given yet." : "Nobody is waiting for a prize. When you confirm a booking that earns a gift, the traveller appears here."}</p></Card>}
      {list.rows.length > 0 && <DataTable label="Winners table" columns={COLUMNS} last="Actions" rows={list.rows.map((w) => ({
        id: w.id, color: w.kind === "gift" ? "pink" : "marigold",
        cells: {
          Winner: <Contact name={w.name} phone={w.phone} email={null} />,
          Prize: <><strong className="font-semibold break-words">{w.prize}</strong><span className="block text-haze">{w.offerTitle}</span>{w.kind === "draw" && <span className="mt-1 block"><Badge tone="wait">Lucky draw</Badge></span>}</>,
          "Booking & branch": (
            <>
              {w.bookingId ? <strong className="font-semibold">{bookingNumber(w.bookingId)}</strong> : <span className="text-haze">Added by hand</span>}
              {w.tourTitle && <span className="block break-words">{w.tourTitle}</span>}<span className="block">{w.branch ?? <None>No branch chosen</None>}</span>
              {w.bookingId && w.status !== "confirmed" && <span className="mt-1 block font-medium text-bad">The booking was cancelled after this was given.</span>}
            </>
          ),
          "Won on": <><When at={w.createdAt} />{w.givenAt && <span className="mt-1 block text-haze">Given <When at={w.givenAt} />{w.givenBy && ` by ${w.givenBy}`}</span>}</>,
        },
        form: (
          <div className="flex flex-wrap items-start gap-2">
            <AdminForm action={winnerGive.bind(null, w.id, !given)} plain className="grid gap-2 max-md:flex-1">
              {given ? <button className={`${PLAIN} border-line hover:border-edge hover:bg-frost/5`}>Not given yet<span className="sr-only"> to {w.name}</span></button>
                : <button className={`${PLAIN} flex items-center justify-center gap-1.5 border-transparent bg-leaf whitespace-nowrap text-ink hover:brightness-95`}><Check className="shrink-0" />Mark as given<span className="sr-only"> to {w.name}</span></button>}
            </AdminForm>
            {admin && canRemove(w) && <AdminForm action={winnerRemove.bind(null, w.id)} plain className="grid gap-2 max-md:flex-1" confirm={`Remove ${w.name} from the winners? Someone else can then win this prize.`}><button className={`${PLAIN} border-bad/30 text-bad hover:border-bad hover:bg-bad/8`}>Remove<span className="sr-only"> {w.name}</span></button></AdminForm>}
          </div>
        ),
      }))} />}
      {list.pages > 1 && <nav aria-label="Pages" className="mt-6 flex items-center gap-3">{list.page > 1 && <Link className="btn btn-line" href={to(list.page - 1)}>Back</Link>}<span className="text-sm">Page {list.page} of {list.pages}</span>{list.page < list.pages && <Link className="btn btn-line" href={to(list.page + 1)}>Next</Link>}</nav>}
      {admin && prizes.length > 0 && (
        <FormPopup id="winner" title="Add a winner" note="For someone who booked at a branch or by phone. Bookings made on the website are added when you confirm them." wide>
          <AdminForm action={winnerAdd} submit="Add winner" clear className="grid gap-4 sm:grid-cols-2 [&>*:nth-last-child(-n+2)]:sm:col-span-2">
            <Field name="prize" label="Prize" choices={prizes} className="sm:col-span-2" />
            <Field name="name" label="Name" autoComplete="off" /><Field name="phone" label="Mobile number" type="tel" autoComplete="off" />
            <Field name="branch" label="Branch" choices={[["", "No branch"], ...offices.map((b) => [b.name, b.name] as [string, string])]} /><Field name="tourTitle" label="Tour" optional autoComplete="off" />
          </AdminForm>
        </FormPopup>
      )}
    </>
  );
}
