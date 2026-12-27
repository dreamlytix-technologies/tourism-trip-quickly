import Image from "next/image";
import Link from "next/link";
import { rupees } from "@/lib/format";
import type { TourCard } from "@/lib/search";
import { tint, type Tint } from "@/lib/tints";
import { howItStarts } from "../tour/price";

/** One place on the flight: a sign with three tours, standing on the opposite side from the plane. The space above and below it is the open view between two places; a jump here stops with the sign near the middle, or just under the header on a short screen. */
export function Stop({ id, title, text, color, photo, tours, more, right }: { id: string; title: string; text: string; color: Tint; photo: string; tours: TourCard[]; more: [href: string, label: string]; right?: boolean }) {
  return (
    <section id={id} data-stop data-plane={right ? -1 : 1} aria-labelledby={`${id}-h`} className="wrap flex scroll-mt-[calc(max(-1.5rem,50svh-27rem)-11svh)] py-[11svh]">
      <div data-panel style={tint(color)} className={`w-full max-w-[30rem] overflow-hidden rounded-[0.75rem_3.5rem_0.75rem_0.75rem] bg-abyss shadow-[0_30px_70px_-30px_rgb(20_10_60/0.7)] ${right ? "md:ml-auto lg:mr-40" : ""}`}>
        <div className="night relative isolate flex min-h-52 flex-col justify-end bg-void p-6 pr-10 md:min-h-60 md:p-7 md:pr-12">
          <Image src={`/media/photos/${photo}`} alt="" fill sizes="(min-width: 48rem) 30rem, 94vw" className="-z-20 object-cover" />
          <div aria-hidden="true" className="absolute inset-0 -z-10 bg-linear-to-t from-[#080b24]/90 via-[#080b24]/45 to-transparent" />
          <h2 id={`${id}-h`} className="display text-4xl text-white md:text-5xl">{title}</h2><p className="mt-2 leading-snug text-white">{text}</p>
        </div>
        <div aria-hidden="true" className="h-1.5 bg-(--tint)" />
        <ul className="px-4 pt-3 md:px-5">
          {tours.map((t) => (
            <li key={t.slug}><Link href={`/tours/${t.slug}`} className="group flex items-center gap-4 rounded-xl p-2 transition-colors hover:bg-(--tint) hover:text-ink">
              <span className="relative block h-18 w-24 shrink-0 overflow-hidden rounded-lg bg-line">{t.image && <Image src={t.image} alt="" fill sizes="6rem" className="object-cover transition-[scale] duration-500 group-hover:scale-110" />}</span>
              <span className="min-w-0 flex-1 leading-snug"><strong className="display block text-[1.35rem]">{t.title}</strong><span className="text-[0.95rem]">{t.days} days. {howItStarts(t)}</span></span>
              <strong className="display shrink-0 text-xl">{rupees(t.salePaise)}</strong>
            </Link></li>
          ))}
        </ul>
        <p className="p-5 pt-3 md:p-6 md:pt-3"><Link href={more[0]} className="btn btn-main w-full">{more[1]}</Link></p>
      </div>
    </section>
  );
}
