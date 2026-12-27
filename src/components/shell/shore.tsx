"use client";
import { useEffect, useRef, useState } from "react";

const FLIGHT = "M-60 140C200 150 420 130 600 110C760 92 800 20 730 14C660 8 660 100 780 112C980 130 1200 70 1500 20";
/** Two equal halves, so sliding by one half repeats without a seam. */
const WAVES = [
  ["back", "var(--color-teal)", "M0 62C240 6 480 6 720 62S1200 118 1440 62S1920 6 2160 62S2640 118 2880 62V161H0Z"],
  ["middle", "var(--color-sky)", "M0 84C180 124 540 124 720 84S1260 44 1440 84S1980 124 2160 84S2700 44 2880 84V161H0Z"],
  ["front", "#0c1033", "M0 112C240 76 480 76 720 112S1200 148 1440 112S1920 76 2160 112S2640 148 2880 112V161H0Z"],
] as const;

/** The footer: a sea with a plane looping above it. It moves only while on screen, and never with reduced motion. */
export function Shore({ children, note }: { children: React.ReactNode; note: React.ReactNode }) {
  const box = useRef<HTMLElement>(null), [seen, setSeen] = useState(false);
  useEffect(() => {
    const o = new IntersectionObserver(([e]) => setSeen(e!.isIntersecting));
    o.observe(box.current!);
    return () => o.disconnect();
  }, []);
  return (
    <footer ref={box} data-moving={seen} className="shore relative mt-auto overflow-hidden">
      <div aria-hidden="true" className="relative h-52 md:h-72">
        <svg viewBox="0 0 1440 170" className="absolute top-0 left-1/2 w-[60rem] -translate-x-1/2 md:w-full md:min-w-[60rem]">
          <path d={FLIGHT} fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="2 11" strokeLinecap="round" className="text-haze/70" />
          <g className="shore-plane" style={{ offsetPath: `path("${FLIGHT}")` }}>
            <path transform="scale(2.3) translate(-12 -12)" className="fill-coral" d="M21.5 12c0-.9-.8-1.5-1.8-1.5h-5L9.5 3H7.4l2.4 7.5H5.3L3.6 8.3H2L3 12l-1 3.7h1.6l1.7-2.2h4.5L7.4 21h2.1l5.2-7.5h5c1 0 1.8-.6 1.8-1.5Z" />
          </g>
        </svg>
        {WAVES.map(([name, fill, d]) => (
          <svg key={name} viewBox="0 0 2880 160" preserveAspectRatio="none" className={`shore-wave shore-${name} absolute -bottom-px left-0 h-28 w-[max(200%,90rem)] md:h-40`}><path d={d} fill={fill} /></svg>
        ))}
      </div>
      <div className="night pt-6 pb-24 md:pb-12">
        {children}
        <div className="wrap mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-6 text-sm text-haze">
          {note}
        </div>
      </div>
    </footer>
  );
}
