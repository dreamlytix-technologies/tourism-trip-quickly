"use client";
import { motion, useReducedMotion, useScroll } from "motion/react";
import { useRef } from "react";
import { TINTS, tint } from "@/lib/tints";

/** The day plan as a route: the line fills as you read down it. */
export function RouteLine({ days }: { days: { day: number; text: string }[] }) {
  const ref = useRef<HTMLOListElement>(null);
  const still = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 65%", "end 65%"] });
  return (
    <ol ref={ref} className="relative">
      <li aria-hidden="true" role="presentation" className="absolute top-5 bottom-8 left-[1.2rem] w-0.5 bg-line">
        <motion.span className="block h-full w-full origin-top bg-linear-to-b from-coral via-pink to-violet" style={{ scaleY: still ? 1 : scrollYProgress }} />
      </li>
      {days.map((d, i) => (
        <li key={d.day} style={tint(TINTS[i % TINTS.length]!)} className="relative grid grid-cols-[2.5rem_1fr] gap-4 pb-5 last:pb-0">
          <span className="relative z-10 mt-3 grid size-10 place-items-center rounded-full bg-(--tint) font-bold text-ink shadow-md tabular-nums">
            <span className="sr-only">Day </span>{d.day}
          </span>
          <div className="bento rounded-2xl p-4 sm:p-5">
            <p className="inline-flex items-center gap-2 font-semibold mb-1 text-haze"><span aria-hidden="true" className="size-2 rounded-full bg-(--tint)" />Day {d.day}</p>
            <p className="break-words text-frost/92">{d.text}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}
