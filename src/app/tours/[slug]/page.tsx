import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { EnquiryForm } from "@/components/enquiry-form";
import { GiftLine } from "@/components/offers/gift";
import { Header } from "@/components/shell/header";
import { Onward } from "@/components/shell/onward";
import { Back, Check, Close } from "@/components/shell/icons";
import { BookLink } from "@/components/tour/book-link";
import { howItStarts, length, priceBasis, Was } from "@/components/tour/price";
import { RouteLine } from "@/components/tour/route-line";
import { RouteMap } from "@/components/tour/route-map";
import { TourCard } from "@/components/tour/tour-card";
import { TermsTables } from "@/components/tour/terms-tables";
import { longDate } from "@/lib/dates";
import { rupees } from "@/lib/format";
import { creditFor, isLarge } from "@/lib/photos";
import { giftFor } from "@/lib/offers";
import { getBranches, getOffers, getTour, getTours } from "@/lib/queries";
import { askAbout } from "@/lib/site";
import { tint, tourKind } from "@/lib/tints";
import { JsonLd, touristTrip } from "@/lib/structured-data";

export const revalidate = 300;
export const generateStaticParams = async () => (await getTours()).map((t) => ({ slug: t.slug }));

export async function generateMetadata({ params }: PageProps<"/tours/[slug]">): Promise<Metadata> {
  const t = await getTour((await params).slug);
  if (!t) return { title: "Tour not found" };
  return {
    title: `${t.title} tour, ${length(t)}`, alternates: { canonical: `/tours/${t.slug}` },
    description: `${t.title} group tour: ${length(t)}, ${rupees(t.salePaise)} ${priceBasis(t)}. ${howItStarts(t)}. Route: ${t.stops.join(", ")}.`.slice(0, 300),
  };
}

export default async function TourPage({ params }: PageProps<"/tours/[slug]">) {
  const t = await getTour((await params).slug);
  if (!t) notFound();
  const [all, branches, offers] = await Promise.all([getTours(), getBranches(), getOffers()]), offer = giftFor(offers, t.slug);
  const near = all.filter((x) => x.slug !== t.slug && (x.hub === t.hub || x.categories.some((c) => c !== "durga-puja-offer" && c !== "honeymoon" && t.categories.includes(c))))
    .sort((a, b) => Number(b.hub === t.hub) - Number(a.hub === t.hub)).slice(0, 3);
  const ask = askAbout(t.title, t.days), photo = creditFor(t.image), kind = tourKind(t);
  return (
    <>
      <JsonLd data={touristTrip(t)} />
      <Header />
      <main id="main">
        <section style={tint(kind.tint)} className="night relative isolate -mt-16 overflow-hidden pt-16">
          {t.image && <Image src={t.image} alt="" fill preload fetchPriority="high" loading="eager" sizes="100vw" className={`-z-20 object-cover ${isLarge(t.image) ? "" : "scale-125 blur-2xl"}`} />}
          <div className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgb(4_7_18/0.72),rgb(4_7_18/0.18)_36%,rgb(6_9_19/0.72)_70%,rgb(6_9_19/0.96)),radial-gradient(65%_65%_at_12%_82%,color-mix(in_srgb,var(--tint)_26%,rgb(6_9_19/0.6)),transparent)]" />
          <div className="wrap flex min-h-[min(45rem,82svh)] flex-col justify-end pt-28 pb-10">
            <div className="relative z-10 mb-4 flex flex-wrap items-center gap-3">
              <Link href={t.region === "national" ? "/domestic" : "/international"} className="btn btn-line min-h-9 px-3.5 text-sm"><Back />{t.region === "national" ? "Domestic" : "International"} tours</Link>
              <span className="rounded-full bg-(--tint) px-3.5 py-1.5 text-sm font-semibold text-ink">{kind.name}</span>
            </div>
            <h1 className="display mt-1 text-[clamp(2.8rem,9vw,7.75rem)] drop-shadow-[0_12px_36px_rgb(0_0_0/0.45)]">{t.title}</h1>
            <div className="glass mt-8 grid items-center gap-x-8 gap-y-5 rounded-3xl p-5 sm:p-6 md:grid-cols-[auto_1fr_auto]">
              <p className="leading-tight">
                <Was t={t} />
                <span className="block text-4xl font-semibold tracking-tight tabular-nums">{rupees(t.salePaise)}</span>
                <span className="text-sm text-haze">{priceBasis(t)}</span>
              </p>
              <p className="text-base leading-snug md:border-l md:border-line md:pl-8">
                <strong className="display block text-2xl">{length(t)}</strong>
                <span className="mt-0.5 block text-haze">{howItStarts(t)}</span>
              </p>
              <div className="flex flex-wrap gap-3">
                <BookLink slug={t.slug} className="btn bg-(--tint) text-ink hover:brightness-105" />
                <a href="#enquire" className="btn btn-line">Send an enquiry</a>
              </div>
            </div>
            {offer?.gift && <div className="mt-4 w-fit max-w-full"><GiftLine gift={offer.gift} title={offer.title} /></div>}
            {photo && <p className="mt-4 text-sm text-haze">Photo: {photo.place}, by {photo.author || "unknown author"}, <Link href="/credits" className="link">{photo.license}</Link></p>}
          </div>
        </section>

        <div className="wrap grid grid-cols-1 gap-12 py-14 lg:grid-cols-[1fr_25rem] lg:gap-14">
          <div className="min-w-0 space-y-16">
            <section aria-label="Route">
              <div className="bento overflow-hidden rounded-3xl p-2 empty:hidden [&>svg]:rounded-2xl"><RouteMap stops={t.route} /></div>
              <ol className="mt-5 flex flex-wrap gap-2">
                {t.stops.map((s, i) => (
                  <li key={i} className="inline-flex items-center gap-2 rounded-full border border-line bg-abyss/80 px-3.5 py-1.5 text-sm font-medium">
                    <span className="text-xs font-semibold text-ion tabular-nums">{i + 1}</span>{s}
                  </li>
                ))}
              </ol>
            </section>
            <section aria-labelledby="plan">
              <h2 id="plan" className="display mb-7 text-3xl md:text-4xl">Day by day</h2>
              <RouteLine days={t.itinerary} />
            </section>
            <section aria-labelledby="price-includes">
              <h2 id="price-includes" className="display text-3xl md:text-4xl">What the price covers</h2>
              <div className="mt-6 grid gap-5 sm:grid-cols-2">
                {([["Included", t.included, Check, "bg-teal text-ink"], ["Not included", t.excluded, Close, "bg-frost/12 text-haze"]] as const).map(([name, items, Icon, tone]) => (
                  <div key={name} className="bento rounded-2xl p-6">
                    <h3 className="display text-2xl">{name}</h3>
                    <ul className="mt-4 space-y-3">
                      {items.map((x, i) => (
                        <li key={i} className="flex items-start gap-3 text-[0.96875rem]">
                          <span className={`mt-0.5 grid size-6 shrink-0 place-items-center rounded-full ${tone}`}><Icon /></span>
                          <span className="text-frost/90">{x}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </section>
            <section aria-labelledby="terms">
              <h2 id="terms" className="display mb-6 text-3xl md:text-4xl">Payment and cancellation</h2>
              <TermsTables terms={t.terms} />
            </section>
          </div>

          <aside className="space-y-6 lg:order-none">
            {t.dates.length > 0 && (
              <section aria-labelledby="dates" className="bento rounded-2xl p-6">
                <h2 id="dates" className="display text-2xl">Departures</h2>
                <ul className="mt-3">
                  {t.dates.map((d) => <li key={d.date} className="flex justify-between border-b border-line py-2.5 last:border-b-0"><span>{longDate(d.date)}</span><span className="font-semibold tabular-nums">{rupees(d.pricePaise)}</span></li>)}
                </ul>
                <BookLink slug={t.slug} className="btn btn-main mt-4 w-full" />
              </section>
            )}
            {t.groupPrices.length > 0 && (
              <section aria-labelledby="groups" className="bento rounded-2xl p-6">
                <h2 id="groups" className="display text-2xl">Price by group size</h2>
                <ul className="mt-3">
                  {t.groupPrices.map((g) => <li key={g.people} className="flex justify-between border-b border-line py-2.5 last:border-b-0"><span>{g.people} people</span><span><strong className="tabular-nums">{rupees(g.paise)}</strong> <span className="text-sm text-haze">each</span></span></li>)}
                </ul>
              </section>
            )}
            {t.peakNote && (
              <p style={tint("marigold")} className="tile rounded-2xl p-5 text-sm font-medium leading-relaxed">
                Prices are higher in peak season. Confirm the price for your dates before you pay.
              </p>
            )}
            <section id="enquire" aria-labelledby="enquire-h" className="glass rounded-3xl p-6 scroll-mt-6 lg:sticky lg:top-24">
              <h2 id="enquire-h" className="display mb-5 text-2xl">Ask about this tour</h2>
              <EnquiryForm subject={`${t.title}, ${t.days} days`} source={`/tours/${t.slug}`} branches={branches.map((b) => b.name)} whatsappHref={ask} />
            </section>
          </aside>
        </div>

        {near.length > 0 && (
          <section className="pb-24" aria-labelledby="near">
            <div className="wrap">
              <h2 id="near" className="display mb-8 text-3xl md:text-4xl">Similar tours</h2>
              <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{near.map((x) => <li key={x.slug}><TourCard tour={x} /></li>)}</ul>
            </div>
          </section>
        )}
        {/kashmir|srinagar/i.test([t.title, ...t.stops].join(" "))
          ? <Onward href="/hotels" title="Hotels in Kashmir" text="Srinagar and Pahalgam, with nightly rates." photo="kashmir-4.jpg" />
          : <Onward href="/#start" title="Fly the whole route" text="Go from the snow line to the sea and pick another place." photo="ladakh-0.jpg" />}
      </main>
    </>
  );
}
