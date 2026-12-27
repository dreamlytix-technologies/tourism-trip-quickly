import type { Metadata } from "next";
import Image from "next/image";
import { Onward } from "@/components/shell/onward";
import { Prints } from "@/components/shell/exhibits";
import { PageHead } from "@/components/shell/page-head";
import { Chat, Next, Phone } from "@/components/shell/icons";
import { rupees } from "@/lib/format";
import { getHotels } from "@/lib/queries";
import { tint } from "@/lib/tints";
import { SITE, tel, whatsapp } from "@/lib/site";

export const revalidate = 300;
export const metadata: Metadata = { title: "Hotels in Kashmir", description: "Hotels in Srinagar and Pahalgam with room type, services and nightly rates.", alternates: { canonical: "/hotels" } };
export default async function Hotels() {
  const hotels = await getHotels();
  // One hotel from each town, for the banner.
  const shown = [...new Set(hotels.map((h) => h.city))].flatMap((city) => hotels.find((h) => h.city === city && h.images[0]) ?? []).slice(0, 2);
  return (
    <>
      <PageHead photo="kashmir-1.jpg" title="Hotels in Kashmir" aside={<Prints photos={shown.map((h) => ({ src: h.images[0]!, caption: `${h.name}, ${h.city}` }))} />}>
        {hotels.length > 0 && <p className="mb-3 font-semibold">{hotels.length} hotels, from {rupees(Math.min(...hotels.map((h) => h.salePaise)))} a night plus tax.</p>}
        <p>Rates are per night for two adults. They are higher from 20 December to 5 January and from 15 April to 15 June.</p></PageHead>
      <main id="main" className="wrap space-y-16 py-14">
        {[...new Set(hotels.map((h) => h.city))].map((city) => (
          <section key={city} aria-labelledby={city}>
            <div className="mb-7">
              <h2 id={city} className="display text-3xl md:text-4xl">{city}</h2>
            </div>
            <ul className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {hotels.filter((h) => h.city === city).map((h) => (
                <li key={h.slug} style={tint(city === "Srinagar" ? "sky" : "teal")} className="bento group flex flex-col overflow-hidden rounded-2xl hover:-translate-y-1">
                  {h.images[0] && (
                    <div className="relative overflow-hidden">
                      <Image src={h.images[0]} alt={`${h.name}, ${city}`} width={690} height={468} sizes="(min-width: 64rem) 24rem, (min-width: 48rem) 45vw, 92vw" className="aspect-[3/2] w-full object-cover transition-transform duration-700 group-hover:scale-[1.05]" />
                      <span className="absolute top-3 left-3 rounded-full bg-(--tint) px-3 py-1 text-xs font-semibold text-ink">{h.stars}-star · {h.room}</span>
                    </div>
                  )}
                  <div className="flex flex-1 flex-col p-5">
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0">
                        <h3 className="display text-2xl">{h.name}</h3>
                        <p className="mt-1 text-sm text-haze">{h.area}</p>
                        <p className="mt-2.5 text-sm text-frost/90">{h.services.join(" · ")}</p>
                      </div>
                      <p className="shrink-0 text-right text-sm whitespace-nowrap text-haze">
                        <strong className="block text-2xl leading-tight font-semibold text-frost tabular-nums">{rupees(h.salePaise)}</strong>
                        <s className="mt-1 block"><span className="sr-only">Usual rate </span>{rupees(h.listPaise)}</s>
                        <span className="block">plus {rupees(h.taxPaise)} tax</span>
                      </p>
                    </div>
                  </div>
                  {/* One bar along the foot of the card, in the town's colour. The half you point at grows. */}
                  <div className="hotel-bar flex font-semibold">
                    <a href={whatsapp(`Hello Trip Quickly, I want to check rooms at ${h.name}, ${city}.`)} className="hotel-rooms"><Chat className="size-5" />Check rooms<Next className="hotel-arrow size-5" /><span className="sr-only"> at {h.name} on WhatsApp</span></a>
                    <a href={tel(SITE.phone)} className="hotel-call"><Phone className="size-5" />Call us<span className="sr-only"> about {h.name}</span></a>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </main>
      <Onward href="/domestic?q=kashmir#find" title="See Kashmir with a group" text="Tours with hotels, transport and sightseeing planned." photo="kashmir-3.jpg" />
    </>
  );
}
