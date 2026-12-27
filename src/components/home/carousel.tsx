"use client";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { tint, type Tint } from "@/lib/tints";

export type Slide = { slug: string; title: string; region: string; facts: string; stops: string; price: string; basis: string; image: string; color: Tint };

/**
 * A seat by the window: each tour is the view outside, and the shade comes down and up between two of them. The ring round the active
 * small window drives the timing, so pausing it pauses the tours. They wait while the mouse or keyboard is on them, and stop for good
 * once a visitor picks one or swipes. Reduced motion never auto-plays.
 */
export function Carousel({ slides }: { slides: Slide[] }) {
  const [active, setActive] = useState(0), [seen, setSeen] = useState<number[]>([0]), [ready, setReady] = useState(false);
  const [playing, setPlaying] = useState(true), [held, setHeld] = useState(false), [over, setOver] = useState(false), [moved, setMoved] = useState(false);
  const touch = useRef(0), n = slides.length;
  const go = (i: number) => { const to = (i + n) % n; setSeen((s) => (s.includes(to) ? s : [...s, to])); setActive(to); setMoved(true); };
  const pick = (i: number) => { setPlaying(false); go(i); };
  useEffect(() => { const t = setTimeout(() => setReady(true), 3000); return () => clearTimeout(t); }, []);
  const running = playing && !held && !over;
  return (
    <section data-panel aria-roledescription="carousel" aria-label="Featured tours" style={tint(slides[active]!.color)} className="mx-auto w-full max-w-[22.5rem] touch-pan-y lg:mx-0"
      onTouchStart={(e) => { touch.current = e.touches[0]!.clientX; }}
      onTouchEnd={(e) => { const d = e.changedTouches[0]!.clientX - touch.current; if (Math.abs(d) > 50) pick(active + (d < 0 ? 1 : -1)); }}
      onPointerEnter={(e) => { if (e.pointerType === "mouse") setOver(true); }} onPointerLeave={() => setOver(false)}
      onFocus={(e) => { if (e.target.matches(":focus-visible")) setHeld(true); }} onBlur={() => setHeld(false)}>
      <div className="cabin-window">
        <div aria-live={running ? "off" : "polite"} className="cabin-glass grid grid-cols-[minmax(0,1fr)]">
          {slides.map((s, i) => (
            <div key={s.slug} role="group" aria-roledescription="slide" aria-label={`${i + 1} of ${n}`} inert={i !== active} aria-hidden={i !== active}
              className={`relative col-start-1 row-start-1 flex flex-col items-center justify-end px-9 pb-9 max-[22rem]:px-5 text-center text-white transition-opacity duration-0 motion-safe:delay-200 ${i === active ? "" : "pointer-events-none opacity-0"}`}>
              {(seen.includes(i) || (ready && i === (active + 1) % n)) && <Image src={s.image} alt="" fill sizes="(min-width: 48rem) 36rem, 130vw" fetchPriority={i === 0 ? "auto" : "low"} loading="eager" className="-z-20 object-cover" />}
              <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[linear-gradient(to_top,rgb(8_10_38/0.94)_12%,rgb(8_10_38/0.74)_42%,rgb(8_10_38/0)_72%)]" />
              <h2 className="display text-5xl">{s.title}</h2>
              <p className="mt-1 max-w-64 leading-snug text-balance">{s.facts}</p>
              <p className="mt-2"><strong className="display text-3xl">{s.price}</strong> <span className="text-sm">{s.basis}</span></p>
              <Link href={`/tours/${s.slug}`} className="btn mt-3 w-52 max-[22rem]:w-44 bg-(--tint) text-ink hover:bg-white hover:text-ink">See tour<span className="sr-only">: {s.title}</span></Link>
            </div>
          ))}
          {moved && <div key={active} aria-hidden="true" className="cabin-shade" />}
        </div>
      </div>
      <div role="group" aria-label="Choose a tour" className="mt-5 flex justify-center gap-2.5 max-[22rem]:gap-[3px] sm:gap-3">
        {slides.map((s, i) => (
          <button key={s.slug} type="button" aria-label={s.title} title={s.title} aria-current={i === active} onClick={() => pick(i)}
            className={`relative h-15 w-11 shrink-0 rounded-full bg-white shadow-[0_10px_24px_-8px_rgb(10_10_50/0.7)] transition-[translate] duration-300 ${i === active ? "-translate-y-1" : "hover:-translate-y-1"}`}>
            <Image src={s.image} alt="" width={160} height={220} sizes="5rem" loading="lazy" fetchPriority="low" className="absolute inset-1 h-13 w-9 rounded-full object-cover" />
            {i === active && (
              <svg aria-hidden="true" viewBox="0 0 44 60" className="absolute inset-0 size-full" fill="none" strokeWidth="4">
                <rect key={active} x="2" y="2" width="40" height="56" rx="20" pathLength={1} strokeDasharray="1" onAnimationEnd={() => go(active + 1)} style={{ animationPlayState: running ? "running" : "paused" }} className={`stroke-coral ${playing ? "motion-safe:animate-[ring_5s_linear]" : ""}`} />
              </svg>
            )}
          </button>
        ))}
      </div>
    </section>
  );
}
