"use client";
import { useEffect, useId, useRef } from "react";

const RING = "M8 63C2 48 33 30 62 27S101 33 92 45 62 68 40 71 11 71 8 63Z";
/** The travel bot: a glass globe with a dark visor. Its eyes follow the pointer, and a plane circles it while it thinks. */
export function Tuki({ thinking = false, className = "" }: { thinking?: boolean; className?: string }) {
  const id = useId(), svg = useRef<SVGSVGElement>(null);
  useEffect(() => {
    if (!matchMedia("(pointer: fine) and (prefers-reduced-motion: no-preference)").matches) return;
    let frame = 0;
    const look = (e: PointerEvent) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const el = svg.current, box = el?.getBoundingClientRect();
        if (!el || !box?.width) return;
        const x = e.clientX - box.x - box.width / 2, y = e.clientY - box.y - box.height / 2, far = Math.max(Math.hypot(x, y), 60);
        el.style.setProperty("--look-x", `${(x / far) * 5}px`); el.style.setProperty("--look-y", `${(y / far) * 4}px`);
      });
    };
    addEventListener("pointermove", look, { passive: true });
    return () => { cancelAnimationFrame(frame); removeEventListener("pointermove", look); };
  }, []);
  return (
    <svg ref={svg} viewBox="0 0 100 100" aria-hidden="true" data-thinking={thinking} className={`tuki overflow-visible ${className}`}>
      <defs>
        <radialGradient id={`${id}a`} cx="0.34" cy="0.24" r="0.85"><stop stopColor="#fff" /><stop offset="0.3" stopColor="#a5dcff" /><stop offset="0.68" stopColor="#3b8df2" /><stop offset="1" stopColor="#2b2d9e" /></radialGradient>
        <linearGradient id={`${id}b`} x2="0.3" y2="1"><stop stopColor="#262a78" /><stop offset="1" stopColor="#080b28" /></linearGradient>
        <clipPath id={`${id}c`}><path d="M0 60 100 38V100H0Z" /></clipPath>
      </defs>
      <path d={RING} fill="none" stroke="#ffcb3d" strokeWidth="3" />
      <circle cx="50" cy="50" r="36" fill={`url(#${id}a)`} />
      <rect x="22" y="33" width="56" height="33" rx="16.5" fill={`url(#${id}b)`} stroke="#fff" strokeOpacity="0.55" strokeWidth="1.2" />
      <g className="tuki-look">
        <g className="tuki-eyes" fill="#8ff3ff"><ellipse cx="40" cy="47.5" rx="4.2" ry="6" /><ellipse cx="60" cy="47.5" rx="4.2" ry="6" /></g>
        <path d="M46 57.5q4 3 8 0" fill="none" stroke="#8ff3ff" strokeWidth="1.8" strokeLinecap="round" />
      </g>
      <path d="M30 40c4-4 11-5 18-5" fill="none" stroke="#fff" strokeOpacity="0.5" strokeWidth="2" strokeLinecap="round" />
      <path d={RING} fill="none" stroke="#ffcb3d" strokeWidth="3" clipPath={`url(#${id}c)`} className="tuki-front" />
      <g className="tuki-plane"><path d="M9 0C9-1.1 8-1.7 6.8-1.7H1.6L-3.6-9.6h-2.2l2.4 7.9h-4.6L-9.8-4h-1.7L-10.4 0l-1.1 4h1.7L-8 1.7h4.6L-5.8 9.6h2.2L1.6 1.7h5.2C8 1.7 9 1.1 9 0Z" fill="#ff7a66" stroke="#fff" strokeWidth="1" /></g>
    </svg>
  );
}
