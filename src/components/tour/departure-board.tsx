import Link from "next/link";
import { shortDate } from "@/lib/dates";
import { rupees } from "@/lib/format";
import type { TourCard } from "@/lib/search";
import { tint, tourKind } from "@/lib/tints";
import { ArrowUpRight, Calendar } from "../shell/icons";
import { howItStarts, priceBasis } from "./price";

/** Shown only when there are confirmed departures. */
export const DepartureBoard = ({ tours }: { tours: TourCard[] }) => (
  <ul className="grid gap-3 md:grid-cols-2">
    {tours.map((t) => {
      const kind = tourKind(t);
      return (
        <li key={t.slug} style={tint(kind.tint)} className="bento group relative flex items-center gap-4 rounded-2xl p-4 sm:gap-5 sm:p-5 hover:-translate-y-0.5">
          <div className="flex shrink-0 flex-col items-center justify-center rounded-xl bg-(--tint) px-3 py-2 text-center text-ink min-w-[6.25rem]">
            <Calendar className="mb-0.5" />
            <span className="text-sm font-bold tabular-nums">{shortDate(t.departures[0]!)}</span>
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="display truncate text-xl">
              <Link href={`/tours/${t.slug}`} className="transition-colors before:absolute before:inset-0 group-hover:text-ion">{t.title}</Link>
            </h3>
            <p className="mt-0.5 truncate text-sm text-haze">{t.days} days · {howItStarts(t)}</p>
          </div>
          <div className="shrink-0 text-right">
            <p className="text-lg font-semibold tabular-nums">{rupees(t.salePaise)}</p>
            <p className="flex items-center justify-end gap-1 text-xs text-haze">{priceBasis(t)}<ArrowUpRight className="text-ion transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" /></p>
          </div>
        </li>
      );
    })}
  </ul>
);
