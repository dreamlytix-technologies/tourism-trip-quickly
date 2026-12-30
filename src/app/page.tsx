import Image from "next/image";
import Link from "next/link";
import { Carousel, type Slide } from "@/components/home/carousel";
import { Director } from "@/components/home/director";
import { LatestOffer } from "@/components/home/latest-offer";
import { Reviews } from "@/components/home/reviews";
import { GiftPanel } from "@/components/offers/gift";
import { Prime } from "@/components/offers/prime";
import { Header } from "@/components/shell/header";
import { ArrowUpRight, Building, Chat, Compass, GlobeIcon, Phone, Train } from "@/components/shell/icons";
import { DepartureBoard } from "@/components/tour/departure-board";
import { howItStarts, length, priceBasis } from "@/components/tour/price";
import { TourCard } from "@/components/tour/tour-card";
import { TripTabs } from "@/components/tour/trip-tabs";
import { Journey } from "@/components/world/journey";
import { Stop } from "@/components/world/stop";
import { rupees } from "@/lib/format";
import { isLeft } from "@/lib/offers";
import { isLarge } from "@/lib/photos";
import { getBranches, getCategories, getOffers, getTestimonials, getTours } from "@/lib/queries";
import { CATEGORIES, toursPage } from "@/lib/search";
import { showPhone, tel, whatsapp } from "@/lib/site";
import { tint, type Tint } from "@/lib/tints";
import { JsonLd, travelAgency } from "@/lib/structured-data";

export const revalidate = 300;
const STOPS = [["start", "Start"], ["snow", "Snow"], ["hills", "Hills"], ["temples", "Temples"], ["beaches", "Beaches"], ["abroad", "Abroad"]].map(([id, name]) => ({ id: id!, name: name! }));
/** Tours in the home page banner, in order. */
const BANNER: [string, Tint][] = [["kashmir-10d", "sky"], ["bali-6d", "teal"], ["leh-ladakh-14d", "marigold"], ["dubai-5d", "violet"], ["kedarnath-9d", "coral"], ["thailand-5d", "pink"]];

export default async function Home() {
  const [tours, branches, quotes, offers, kinds] = await Promise.all([getTours(), getBranches(), getTestimonials(), getOffers(), getCategories()]);
  const slides: Slide[] = BANNER.flatMap(([slug, color]) => {
    const t = tours.find((x) => x.slug === slug), image = isLarge(t?.image ?? null) ? t!.image : null;
    return t && image ? [{ slug, title: t.title, region: t.region, facts: `${length(t)}. ${howItStarts(t)}.`, stops: [...new Set(t.stops)].filter((s) => s !== "Kolkata").join(", "), price: rupees(t.salePaise), basis: priceBasis(t), image, color }] : [];
  });
  const gift = offers.findLast((o) => isLeft(o.gift)) ?? offers.findLast((o) => o.gift); // One that still has some, if there is one.
  const pick = (...slugs: string[]) => slugs.flatMap((slug) => tours.find((t) => t.slug === slug) ?? []);
  const dated = tours.filter((t) => t.departures.length).sort((a, b) => a.departures[0]!.localeCompare(b.departures[0]!)).slice(0, 6);
  const domestic = tours.filter((t) => t.region === "national"), abroad = tours.filter((t) => t.region === "international"), byTrain = tours.filter((t) => t.mode === "train");
  const low = (list: typeof tours) => rupees(Math.min(...list.map((t) => t.salePaise)));
  const sets = [["national", "Domestic", domestic] as const, ["international", "International", abroad] as const, ...(["hill-station", "batch", "honeymoon", "pilgrimage", "offbeat", "short-trip"] as const).map((k) => [k, kinds[k] ?? CATEGORIES[k]!, tours.filter((t) => t.categories.includes(k))] as const)];
  const more = (key: string) => toursPage(tours, key === "national" || key === "international" ? { region: key } : { category: key }, kinds);
  const facts = [
    ["/domestic", `${domestic.length}`, "domestic tours", `From ${low(domestic)} per person`, "marigold", Compass],
    ["/international", `${abroad.length}`, "international tours", `From ${low(abroad)} per person`, "violet", GlobeIcon],
    [null, `${byTrain.length}`, "tours by train", "Train from Kolkata included", "teal", Train],
    ["/branches", `${branches.length}`, "branches", "West Bengal and Bangladesh", "pink", Building],
  ] as const;
  return (
    <>
      <JsonLd data={travelAgency(branches)} />
      <Header />
      <main id="main">
        {[["day", "light"], ["night", "dark"]].flatMap(([file, mode]) => [["-phone", "(max-width: 48rem)"], ["", "(min-width: 48.01rem)"]].map(([size, width]) => (
          <link key={file! + size} rel="preload" as="image" href={`/world/${file}-0${size}.webp`} media={`(prefers-color-scheme: ${mode}) and ${width}`} fetchPriority="high" />
        )))}
        <Journey stops={STOPS}>
          <section id="start" data-stop className="wrap flex min-h-svh flex-col justify-between gap-x-10 gap-y-[30svh] pt-24 pb-28 md:pb-24 lg:flex-row lg:items-center lg:pt-20 lg:pr-44">
            <div data-panel className="relative z-20 max-w-2xl">
              <h1 className="display text-[clamp(3.4rem,7.6vw,7.4rem)] leading-[0.88]">Snow to sea, let’s go</h1>
              <LatestOffer offers={offers} tours={tours} />
            </div>
            {slides.length > 0 && <Carousel slides={slides} />}
          </section>
          <Stop id="snow" photo="spiti-1.jpg" color="violet" title="High passes and snow" text="Leh sits at about 3,500 metres. Bring a jacket, even in June." tours={pick("leh-ladakh-14d", "kedarnath-9d", "spiti-valley-14d")} more={[more("offbeat"), "See all offbeat tours"]} />
          <Stop right id="hills" photo="darjeeling-4.jpg" color="leaf" title="Tea hills and quiet lakes" text="Darjeeling is at about 2,050 metres, close enough for a long weekend." tours={pick("darjeeling-3d", "kashmir-10d", "shimla-manali-9d")} more={[more("hill-station"), "See all hill station tours"]} />
          <Stop id="temples" photo="varanasi-0.jpg" color="marigold" title="Temple towns and river lamps" text="Watch the evening lamps on the ghats at Varanasi and Haridwar." tours={pick("varanasi-3d", "haridwar-rishikesh-8d", "north-india-13d")} more={[more("pilgrimage"), "See all pilgrimage tours"]} />
          <Stop right id="beaches" photo="andaman-4.jpg" color="teal" title="Down to the beach" text="White sand in Andaman, long evenings in Goa, houseboats in Kerala." tours={pick("andaman-7d", "goa-9d", "kerala-10d")} more={[more("batch"), "See all beach tours"]} />
          <Stop id="abroad" photo="maldives-1.jpg" color="pink" title="Then across the sea" text={`${abroad.length} international tours, from ${low(abroad)} per person.`} tours={pick("bali-6d", "thailand-5d", "dubai-5d")} more={["/international", "See all international tours"]} />
        </Journey>

        <div className="relative z-10 bg-void">
        <svg aria-hidden="true" viewBox="0 0 1440 90" preserveAspectRatio="none" className="absolute bottom-full left-0 -mb-px h-10 w-full text-void md:h-20"><path fill="currentColor" d="M0 90V48c120-44 240-44 360-6s240 38 360 0 240-38 360 0 240 38 360 0v48z" /></svg>
        <section className="wrap py-14 md:py-20" aria-label="At a glance">
          <ul className="grid grid-cols-2 gap-3.5 md:gap-5 lg:grid-cols-4">
            {facts.map(([href, count, label, note, color, Icon]) => {
              const inner = (
                <div className="flex h-full flex-col justify-between gap-4 p-5 md:p-6">
                  <div className="flex items-center justify-between gap-3">
                    <span className="grid size-10 place-items-center rounded-xl bg-(--tint) text-ink shadow-sm"><Icon /></span>
                    {href && <ArrowUpRight className="text-haze transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-frost" />}
                  </div>
                  <div>
                    <strong className="display block text-3xl tabular-nums md:text-4xl">{count} <span className="text-xl font-medium tracking-normal text-frost/85 md:text-2xl">{label}</span></strong>
                    <span className="mt-1.5 block text-sm text-haze">{note}</span>
                  </div>
                </div>
              );
              return (
                <li key={label} style={tint(color)} className="bento group rounded-2xl hover:-translate-y-0.5">
                  {href ? <Link href={href} className="block h-full rounded-2xl">{inner}</Link> : inner}
                </li>
              );
            })}
          </ul>
        </section>

        <section id="gift" aria-label="Gifts and rewards" className={`wrap grid scroll-mt-20 gap-5 pb-16 md:pb-20 ${gift ? "lg:grid-cols-[1.45fr_1fr]" : ""}`}>
          {gift && <GiftPanel offer={gift} href={`/offers#${gift.slug}`} />}
          <Prime />
        </section>

        {dated.length > 0 && (
          <section className="wrap pb-20" aria-labelledby="next">
            <div className="mb-8">
              <h2 id="next" className="display text-4xl md:text-5xl">Leaving next</h2>
            </div>
            <DepartureBoard tours={dated} />
          </section>
        )}

        <section className="wrap pb-20 md:pb-28" aria-labelledby="trips">
          <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 id="trips" className="display text-4xl md:text-5xl">Choose a trip</h2>
            </div>
          </div>
          <TripTabs groups={sets.map(([key, name, list]) => ({ key, name, count: list.length, cards: (
            <>
              <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{list.slice(0, 6).map((t) => <li key={t.slug}><TourCard tour={t} /></li>)}</ul>
              {list.length > 6 && <p className="mt-10 text-center"><Link href={more(key)} className="btn btn-line px-7">See all {list.length}<span className="sr-only"> {name} tours</span><ArrowUpRight /></Link></p>}
            </>
          ) }))} />
        </section>

        <Director />

        <Reviews quotes={quotes} find={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent("Trip Quickly Tourism, Dumdum, Kolkata")}`} />

        {offers.some((o) => o !== gift) && (
          <section className="wrap grid gap-5 pb-16 md:pb-24" aria-label="Offers">
            {offers.filter((o) => o !== gift).map((o) => (
              <div key={o.slug} style={tint("coral")} className="tile flex flex-wrap items-center justify-between gap-6 rounded-[0.75rem_3.5rem_0.75rem_0.75rem] p-7 md:px-10 md:py-9">
                <div>
                  <h2 className="display text-3xl md:text-4xl">{o.title}</h2>
                  <p className="mt-3 max-w-2xl text-haze">{o.summary}</p>
                </div>
                <Link href="/offers" className="btn btn-main">See {o.tourSlugs.length} tours<ArrowUpRight /></Link>
              </div>
            ))}
          </section>
        )}

        <section className="wrap pb-20 md:pb-24" aria-labelledby="near">
          <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-5">
            <div>
              <h2 id="near" className="display text-4xl md:text-5xl">Talk to a branch</h2>
              <p className="mt-2 text-lg text-haze">Tap your nearest office to call, or visit us in person.</p>
            </div>
            <div className="flex flex-wrap gap-2.5">
              <a href={whatsapp("Hello Trip Quickly, I want to plan a trip.")} className="btn btn-main"><Chat />WhatsApp us</a>
              <Link href="/branches" className="btn btn-line">Branch addresses<ArrowUpRight /></Link>
            </div>
          </div>
          <ul className="mt-7 grid gap-x-12 border-t border-line md:mt-9 md:grid-cols-2 lg:grid-cols-3">
            {branches.map((b) => (
              <li key={b.slug} className="border-b border-line">
                <a href={tel(b.phones[0]!.number)} className="group flex min-h-14 items-center justify-between gap-3 py-3">
                  <span className="sr-only">Call </span>
                  <span className="text-lg leading-tight font-semibold transition-colors group-hover:text-ion">{b.name}</span>
                  <span className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap text-haze tabular-nums transition-colors group-hover:text-ion"><Phone className="text-ion" />{showPhone(b.phones[0]!.number)}</span>
                </a>
              </li>
            ))}
          </ul>
        </section>
        </div>
      </main>
    </>
  );
}
