import Image from "next/image";
import Link from "next/link";
import { shortDate } from "@/lib/dates";
import { rupees } from "@/lib/format";
import type { TourCard as Tour } from "@/lib/search";
import { tint, tourKind } from "@/lib/tints";
import { Calendar, Clock, GiftBox, Pin } from "../shell/icons";
import { howItStarts, length, priceBasis, Was } from "./price";

export function TourCard({ tour: t, as: H = "h3", eager }: { tour: Tour; as?: "h2" | "h3"; eager?: boolean }) {
  const stops = [...new Set(t.stops)].filter((s) => s !== "Kolkata");
  const kind = tourKind(t);
  const save = t.listPaise > t.salePaise ? Math.round(((t.listPaise - t.salePaise) / t.listPaise) * 100) : 0;
  return (
    <article style={tint(kind.tint)} className="bento group relative flex h-full flex-col overflow-hidden rounded-2xl hover:-translate-y-1">
      <div className="relative aspect-[16/11] overflow-hidden bg-abyss">
        {t.image && (
          <Image src={t.image} alt="" fill loading={eager ? "eager" : "lazy"} sizes="(min-width: 75rem) 27rem, (min-width: 45rem) 48vw, 94vw"
            className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.06]" />
        )}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-black/20" />
        <span className="absolute top-3 left-3 rounded-full bg-(--tint) px-3 py-1 text-[0.8125rem] font-semibold text-ink shadow-sm">{kind.name}</span>
        {save >= 5 && (
          <span className="absolute top-3 right-3 rounded-full border border-white/20 bg-[#060913]/80 px-2.5 py-1 text-[0.8125rem] font-semibold text-[#f4f6fc] tabular-nums backdrop-blur-md">Save {save}%</span>
        )}
        {t.gift && <span className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-marigold px-3 py-1 text-[0.8125rem] font-semibold text-ink shadow-sm"><GiftBox />Free {t.gift.toLowerCase()}</span>}
      </div>
      <div className="flex flex-1 flex-col px-5 pt-4 pb-5">
        <div className="flex items-start justify-between gap-4">
          <H className="display text-2xl">
            <Link href={`/tours/${t.slug}`} className="transition-colors before:absolute before:inset-0 before:z-10 before:rounded-2xl group-hover:text-ion focus-visible:outline-none focus-visible:before:outline-2 focus-visible:before:-outline-offset-3 focus-visible:before:outline-ion">{t.title}</Link>
          </H>
          <p className="shrink-0 text-right leading-tight">
            <span className="block text-xl font-semibold tracking-tight tabular-nums">{rupees(t.salePaise)}</span>
            <Was t={t} />
          </p>
        </div>
        <p className="mt-2 flex items-center gap-1.5 text-sm text-frost/90"><Clock className="shrink-0 text-(--tint)" /><span>{length(t)} · {priceBasis(t)}</span></p>
        <p className="mt-1 text-sm text-haze">{howItStarts(t)}</p>
        {stops.length > 1 && (
          <p className="mt-2.5 flex items-center gap-1.5 border-t border-line pt-2.5 text-sm text-haze">
            <Pin className="shrink-0 text-ion" />
            <span className="line-clamp-1">{stops.join(" · ")}</span>
          </p>
        )}
        {t.departures[0] && (
          <p className="mt-auto inline-flex items-center gap-1.5 self-start pt-3 text-sm font-semibold text-ion">
            <Calendar className="shrink-0" />Next: {shortDate(t.departures[0])}
          </p>
        )}
      </div>
    </article>
  );
}
