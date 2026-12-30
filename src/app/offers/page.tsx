import type { Metadata } from "next";
import Link from "next/link";
import { Onward } from "@/components/shell/onward";
import { Tag } from "@/components/shell/exhibits";
import { PageHead } from "@/components/shell/page-head";
import { ArrowUpRight, Chat } from "@/components/shell/icons";
import { GiftPanel } from "@/components/offers/gift";
import { PastGifts } from "@/components/offers/past-gifts";
import { Prime } from "@/components/offers/prime";
import { Ticket } from "@/components/tour/ticket";
import { longDate } from "@/lib/dates";
import { plural } from "@/lib/format";
import { saving } from "@/lib/offers";
import { getOffers, getTours } from "@/lib/queries";
import { whatsapp } from "@/lib/site";

/** An offer on most of our tours shows its best few and links to the full lists. */
const MANY = 20, SHOWN = 7;
export const revalidate = 300;
export const metadata: Metadata = { title: "Offers", description: "Current offers on Trip Quickly group tours from Kolkata.", alternates: { canonical: "/offers" } };
export default async function Offers() {
  const [offers, tours] = await Promise.all([getOffers(), getTours()]);
  const cuts = tours.filter((t) => offers.some((o) => o.tourSlugs.includes(t.slug))).map(saving).filter((n) => n > 0);
  return (
    <>
      <PageHead photo="goa-1.jpg" title="Offers" aside={cuts.length > 0 && <Tag top="Save up to" big={`${Math.max(...cuts)}%`} small={`on ${plural(cuts.length, "tour")}, compared with the usual price`} />}><p>The reduced price is already on each tour. There is no code to enter.</p></PageHead>
      <main id="main" className="wrap space-y-16 py-14">
        {offers.length === 0 && <p className="text-lg">No offers are running right now. <Link href="/domestic?sort=price#find" className="link font-semibold">See tours by lowest price</Link>.</p>}
        {[...offers].reverse().map((o) => {
          const all = tours.filter((t) => o.tourSlugs.includes(t.slug)).sort((a, b) => saving(b) - saving(a)), [best, ...rest] = all.slice(0, all.length > MANY ? SHOWN : MANY), has = (r: string) => all.filter((t) => t.region === r).length;
          return (
            <section key={o.slug} aria-labelledby={o.slug}>
              <div className="mb-8 flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
                <div>
                  <h2 id={o.slug} className="display text-4xl md:text-5xl">{o.title}</h2>
                  <p className="mt-3 max-w-prose text-lg text-haze">{o.summary}{o.endsOn && ` Ends ${longDate(o.endsOn)}.`}</p>
                </div>
                <a href={whatsapp(`Hello Trip Quickly, I want to know more about your offer: ${o.title}.`)} className="btn btn-main"><Chat />Ask about this offer</a>
              </div>
              {o.gift && <div className="mb-5"><GiftPanel offer={o} as="h3" /></div>}
              {best && <Ticket tour={best} big={saving(best) > 0} />}
              {rest.length > 0 && <ul className="mt-5 grid gap-5 lg:grid-cols-2">{rest.map((t) => <li key={t.slug}><Ticket tour={t} /></li>)}</ul>}
              {all.length > MANY && (
                <p className="mt-7 flex flex-wrap items-center gap-3"><span className="mr-2 text-lg">{plural(all.length, "tour")} in this offer.</span>
                  {([["national", "/domestic", "domestic"], ["international", "/international", "international"]] as const).map(([r, href, name]) => has(r) > 0 && <Link key={r} href={`${href}#find`} className="btn btn-line">See {name} tours<ArrowUpRight /></Link>)}
                </p>
              )}
            </section>
          );
        })}
        <div className="grid gap-x-5 gap-y-12 lg:grid-cols-2"><Prime /><PastGifts /></div>
      </main>
      <Onward href="/international" title="Thinking further away?" text="Bali, Thailand, Dubai and more." photo="balicliff-1.jpg" />
    </>
  );
}
