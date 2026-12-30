import Image from "next/image";
import Link from "next/link";
import { GiftPicture } from "@/components/offers/gift";
import { ArrowUpRight } from "@/components/shell/icons";
import { priceBasis, Was } from "@/components/tour/price";
import { longDate } from "@/lib/dates";
import { plural, rupees } from "@/lib/format";
import { giftFor, giftRule, latestOffer, saving, type Gift } from "@/lib/offers";
import type { TourCard } from "@/lib/search";

/** In the home banner: the newest offer from the admin panel, with the three tours that save the most. */
export function LatestOffer({ offers, tours: all }: { offers: (Parameters<typeof latestOffer>[0][number] & { gift: Gift | null })[]; tours: TourCard[] }) {
  const { offer, tours } = latestOffer(offers, all), top = saving(tours[0] ?? { listPaise: 0, salePaise: 0 });
  const gift = tours[0] && giftFor(offers, tours[0].slug)?.gift;
  if (!tours.length) return null;
  return (
    <section aria-labelledby="latest-offer" className="mt-6 overflow-hidden rounded-[0.75rem_2.5rem_0.75rem_0.75rem] bg-abyss shadow-[0_24px_50px_-26px_rgb(20_10_60/0.6)]">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 bg-marigold px-5 py-4 text-ink md:px-6">
        <div className="min-w-0">
          <p className="text-sm font-semibold">{offer ? "Latest offer" : "Best prices right now"}</p>
          <h2 id="latest-offer" className="display text-3xl leading-none md:text-4xl">{top > 0 ? `Save up to ${top}%` : offer!.title}</h2>
          {offer && (top > 0 || offer.endsOn) && <p className="mt-1.5 text-sm leading-snug font-medium break-words">{[top > 0 && offer.title, offer.endsOn && `Ends ${longDate(offer.endsOn)}`].filter(Boolean).join(". ")}</p>}
        </div>
        <Link href={offer ? `/offers#${offer.slug}` : "/offers"} className="btn bg-ink text-white hover:brightness-125">{offer ? `See ${plural(tours.length, "tour")}` : "See offers"}<ArrowUpRight /></Link>
      </div>
      {gift && (
        <Link href="#gift" className="group flex items-center gap-3 bg-ink px-5 py-2 text-white focus-visible:-outline-offset-4 focus-visible:outline-marigold md:px-6">
          <GiftPicture gift={gift} sizes="3rem" className="h-13 w-auto shrink-0 text-3xl" />
          <span className="min-w-0 flex-1 text-sm leading-snug"><strong className="block text-base font-semibold text-marigold">Free {gift.name.toLowerCase()}{gift.left !== null && `, ${gift.left} left`}</strong>{giftRule(gift, rupees)}</span>
          <ArrowUpRight className="shrink-0 rotate-90 text-xl transition-transform group-hover:translate-y-0.5" />
        </Link>
      )}
      <ul className="grid grid-cols-1 gap-x-4 gap-y-1 p-3 sm:grid-cols-3 md:p-4">
        {tours.slice(0, 3).map((t) => (
          <li key={t.slug} className="group relative flex items-center gap-3 rounded-xl p-2 transition-colors hover:bg-ion/8 sm:flex-col sm:items-stretch sm:gap-2">
            <div className="relative h-14 w-20 shrink-0 overflow-hidden rounded-lg bg-void sm:h-24 sm:w-full">
              {t.image && <Image src={t.image} alt="" fill sizes="13rem" loading="eager" fetchPriority="low" className="object-cover transition-transform duration-500 group-hover:scale-105" />}
              {saving(t) > 0 && <span className="absolute top-1.5 left-1.5 hidden rounded-full bg-coral px-2 py-0.5 text-sm font-semibold text-ink sm:block">{saving(t)}% off</span>}
            </div>
            <div className="min-w-0 flex-1 leading-tight">
              <h3 className="truncate font-semibold"><Link href={`/tours/${t.slug}`} className="before:absolute before:inset-0 before:rounded-xl focus-visible:outline-none focus-visible:before:outline-3 focus-visible:before:outline-ion">{t.title}</Link></h3>
              <p className="mt-0.5 flex flex-wrap items-baseline gap-x-1.5"><strong className="text-lg font-semibold tabular-nums">{rupees(t.salePaise)}</strong><Was t={t} /></p>
              <p className="text-sm text-haze">{priceBasis(t)}</p>
            </div>
            {saving(t) > 0 && <span className="shrink-0 rounded-full bg-coral px-2 py-0.5 text-sm font-semibold text-ink sm:hidden">{saving(t)}% off</span>}
          </li>
        ))}
      </ul>
    </section>
  );
}
