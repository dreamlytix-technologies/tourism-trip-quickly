"use client";
import { useEffect, useRef, useState } from "react";
import type { Review, Reviews as Google } from "@/lib/reviews";
import { tint, type Tint } from "@/lib/tints";
import { ArrowUpRight, Back, Next, User } from "../shell/icons";

const COLORS: Tint[] = ["marigold", "teal", "pink", "sky", "leaf", "violet"];
const round = "grid size-12 place-items-center rounded-full bg-frost text-void transition-[scale,opacity] hover:scale-105 active:scale-95 disabled:opacity-30 disabled:hover:scale-100";
const STAR = "M12 2.6l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.4l-5.8 3.1 1.1-6.5L2.6 9.4l6.5-.9z";
const Stars = ({ n, className = "" }: { n: number; className?: string }) => (
  <span role="img" aria-label={`${n.toFixed(1).replace(".0", "")} out of 5 stars`} className={`inline-flex gap-0.5 text-[#fbbc04] ${className}`}>
    {[1, 2, 3, 4, 5].map((i) => <svg key={i} viewBox="0 0 24 24" aria-hidden="true" className="size-5" fill="currentColor"><path className={i <= Math.round(n) ? "" : "text-frost/20"} fill="currentColor" d={STAR} /></svg>)}
  </span>
);
/** Google's rules set this wording, typeface and colour. */
const GoogleMaps = ({ className = "" }: { className?: string }) => <span translate="no" className={`font-[Roboto,Arial,sans-serif] text-base font-normal whitespace-nowrap tracking-normal text-white in-data-[theme=light]:text-[#1f1f1f] ${className}`}>Google Maps</span>;

function Face({ r }: { r: Review }) {
  const [broken, setBroken] = useState(false);
  return r.photo && !broken
    // eslint-disable-next-line @next/next/no-img-element -- Google's pictures may not be copied to our server.
    ? <img src={r.photo} alt="" width={48} height={48} referrerPolicy="no-referrer" onError={() => setBroken(true)} className="size-12 shrink-0 rounded-full object-cover" />
    : <span aria-hidden="true" className="display grid size-12 shrink-0 place-items-center rounded-full bg-(--tint) text-xl text-ink">{[...r.author][0]}</span>;
}

/** Laid out like a review on Google: who and when, the stars, then the words. */
const CARD = "bento flex h-full min-h-[18rem] flex-col rounded-2xl p-5 md:p-6";
/** Several cards side by side. Swipe, scroll or use the arrows. Our own comments show until Google's reviews arrive. */
export function Reviews({ quotes, find }: { quotes: { id: number; text: string; lang: string }[]; find: string }) {
  const box = useRef<HTMLElement>(null), track = useRef<HTMLUListElement>(null);
  const [google, setGoogle] = useState<Google>(), [ends, setEnds] = useState({ start: true, end: false });
  useEffect(() => {
    // Each request can cost money, so ask only when someone is about to see the section.
    const near = new IntersectionObserver(([e]) => {
      if (!e!.isIntersecting) return;
      near.disconnect();
      fetch("/api/reviews").then((r) => (r.status === 200 ? r.json() : null)).then((g: Google | null) => { if (g) setGoogle(g); }).catch(() => {});
    }, { rootMargin: "500px" });
    near.observe(box.current!);
    return () => near.disconnect();
  }, []);
  useEffect(() => {
    const el = track.current!, read = () => setEnds({ start: el.scrollLeft < 8, end: el.scrollLeft + el.clientWidth > el.scrollWidth - 8 });
    const size = new ResizeObserver(read);
    read(); size.observe(el); el.addEventListener("scroll", read, { passive: true });
    return () => { size.disconnect(); el.removeEventListener("scroll", read); };
  }, [google]);
  const move = (by: number) => { const el = track.current!; el.scrollBy({ left: by * el.firstElementChild!.getBoundingClientRect().width, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); };
  return (
    <section ref={box} aria-roledescription="carousel" aria-labelledby="say" className="overflow-hidden py-16 md:py-24">
      <div className="wrap grid gap-9 lg:grid-cols-[19rem_1fr] lg:gap-12">
        <div className="flex flex-col items-start">
          <h2 id="say" className="display text-5xl md:text-6xl">What travellers say</h2>
          {google ? (
            <>
              <div className="bento mt-6 w-full rounded-2xl p-5">
                <GoogleMaps className="block text-lg" />
                <p className="mt-2 flex items-center gap-4"><strong className="display text-5xl tabular-nums">{google.rating.toFixed(1)}</strong><span><Stars n={google.rating} /><span className="block text-sm text-haze">{google.count.toLocaleString("en-IN")} ratings</span></span></p>
              </div>
              <div className="mt-5 flex flex-wrap gap-2">
                {google.all && <a href={google.all} className="btn btn-main">Read all<span className="sr-only"> reviews on Google Maps</span><ArrowUpRight /></a>}
                {google.write && <a href={google.write} className="btn btn-line">Write a review</a>}
              </div>
            </>
          ) : (
            <>
              <p className="mt-5 text-lg text-haze">In their own words, after coming home.</p>
              <a href={find} className="btn btn-line mt-6">Find us on Google Maps<ArrowUpRight /></a>
            </>
          )}
        </div>
        <div className="min-w-0">
          <ul key={google ? "google" : "own"} ref={track} tabIndex={0} aria-label="Reviews" className="no-bar relative -mr-[max(1.25rem,calc((100vw-84rem)/2))] flex snap-x snap-mandatory overflow-x-auto rounded-lg pr-5">
            {google ? google.reviews.map((r, i) => (
              <li key={r.id} className="w-[88%] shrink-0 snap-start pr-4 sm:w-[24rem] md:pr-5">
                <article style={tint(COLORS[i % COLORS.length]!)} className={CARD}>
                  <div className="flex items-center gap-3">
                    <Face r={r} />
                    <p className="min-w-0 leading-tight">{r.profile ? <a href={r.profile} className="block truncate font-semibold hover:underline">{r.author}</a> : <strong className="block truncate font-semibold">{r.author}</strong>}<span className="text-sm text-haze">Review on <GoogleMaps className="text-sm!" /></span></p>
                  </div>
                  <p className="mt-4 flex items-center gap-2.5"><Stars n={r.rating} /><span className="text-sm text-haze">{r.when}</span></p>
                  <p lang={r.lang || undefined} className="mt-3 mb-4 line-clamp-6 leading-relaxed whitespace-pre-line">{r.text}</p>
                  <p className="mt-auto flex items-center justify-between gap-3 border-t border-line pt-3.5 text-sm"><a href={r.url} className="link font-semibold">Full review on <GoogleMaps className="text-sm!" /><span className="sr-only"> by {r.author}</span></a>{r.report && <a href={r.report} className="link">Report<span className="sr-only"> review by {r.author}</span></a>}</p>
                </article>
              </li>
            )) : quotes.map((q, i) => (
              <li key={q.id} className="w-[88%] shrink-0 snap-start pr-4 sm:w-[24rem] md:pr-5">
                {/* We hold no name, stars or link for these, so the card claims none and does not say Google. */}
                <blockquote style={tint(COLORS[i % COLORS.length]!)} className={CARD}>
                  <footer className="flex items-center gap-3"><span aria-hidden="true" className="grid size-12 shrink-0 place-items-center rounded-full bg-(--tint) text-xl text-ink"><User /></span><strong className="font-semibold">Trip Quickly traveller</strong></footer>
                  <p lang={q.lang} className="mt-4 text-lg leading-relaxed">{q.text}</p>
                </blockquote>
              </li>
            ))}
          </ul>
          <div className="mt-5 flex flex-wrap items-center justify-end gap-x-8 gap-y-4">
            {google && !google.sample && <p className="min-w-0 flex-1 basis-72 text-sm text-haze">Most relevant first, as ordered by Google. Google does not verify reviews, but removes fake ones it finds. <a href="https://support.google.com/contributionpolicy/answer/7400114" className="link">How reviews work</a></p>}
            <div className="flex shrink-0 gap-2.5">
              <button type="button" aria-label="Previous reviews" disabled={ends.start} onClick={() => move(-1)} className={round}><Back /></button>
              <button type="button" aria-label="Next reviews" disabled={ends.end} onClick={() => move(1)} className={round}><Next /></button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
