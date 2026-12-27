import Image from "next/image";
import Link from "next/link";
import { rupees } from "@/lib/format";
import { saving } from "@/lib/offers";
import type { TourCard as Tour } from "@/lib/search";
import { tint, tourKind } from "@/lib/tints";
import { Clock, Pin } from "../shell/icons";
import { howItStarts, length, priceBasis, Was } from "./price";

/** A reduced tour as a travel ticket. The stub to tear off says what you save. `big` is for the one at the top. */
export function Ticket({ tour: t, big }: { tour: Tour; big?: boolean }) {
  const save = saving(t), stops = [...new Set(t.stops)].filter((s) => s !== "Kolkata");
  return (
    <article style={tint(tourKind(t).tint)} className={`ticket group h-full ${big ? "ticket-big" : ""}`}>
      <div className="ticket-paper">
        <div className={`relative min-h-44 shrink-0 overflow-hidden ${big ? "sm:w-[34%] lg:min-h-80 lg:w-[44%]" : "sm:w-40 xl:w-48"}`}>
          {t.image && <Image src={t.image} alt="" fill loading={big ? "eager" : "lazy"} sizes={big ? "(min-width: 64rem) 38rem, (min-width: 40rem) 34vw, 92vw" : "(min-width: 40rem) 12rem, 92vw"} className="object-cover transition-transform duration-700 group-hover:scale-105" />}
        </div>
        <div className={`flex min-w-0 flex-1 flex-col justify-center p-5 ${big ? "lg:p-10" : ""}`}>
          {big && <p className="mb-2 font-semibold text-ion">Biggest discount in this offer</p>}
          <h3 className={`display text-balance ${big ? "text-3xl lg:text-5xl" : "text-2xl"}`}>
            <Link href={`/tours/${t.slug}`} className="transition-colors before:absolute before:inset-0 before:z-10 group-hover:text-ion focus-visible:outline-none focus-visible:before:outline-3 focus-visible:before:-outline-offset-6 focus-visible:before:outline-ion">{t.title}</Link>
          </h3>
          <p className={`mt-2 flex items-center gap-1.5 text-frost/90 ${big ? "" : "text-sm"}`}><Clock className="shrink-0 text-ion" />{length(t)}</p>
          <p className={`mt-1 text-haze ${big ? "" : "text-sm"}`}>{howItStarts(t)}</p>
          {big && stops.length > 1 && <p className="mt-1 flex items-start gap-1.5 text-haze"><Pin className="mt-1 shrink-0 text-ion" />{stops.join(", ")}</p>}
          <p className={`flex flex-wrap items-baseline gap-x-2 ${big ? "mt-5" : "mt-3"}`}>
            <strong className={`font-semibold tabular-nums ${big ? "text-3xl lg:text-4xl" : "text-2xl"}`}>{rupees(t.salePaise)}</strong>
            <Was t={t} /><span className="text-sm text-haze">{priceBasis(t)}</span>
          </p>
        </div>
        <div className="ticket-stub">
          {save > 0 ? <><strong className={`display leading-none ${big ? "text-4xl lg:text-7xl" : "text-4xl"}`}>{save}%</strong><span className={`leading-tight font-medium ${big ? "lg:text-lg" : "text-sm"}`}>You save {rupees(t.listPaise - t.salePaise)}</span></> : <span className="font-semibold">On offer</span>}
        </div>
      </div>
    </article>
  );
}
