"use client";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { kindTint, tint } from "@/lib/tints";

/** Each group's cards are rendered on the server; this only swaps which set is on show. */
export function TripTabs({ groups }: { groups: { key: string; name: string; count: number; cards: React.ReactNode }[] }) {
  const [on, setOn] = useState(groups[0]!.key);
  const move = (e: React.KeyboardEvent) => {
    const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const next = groups[(groups.findIndex((g) => g.key === on) + step + groups.length) % groups.length]!;
    setOn(next.key);
    document.getElementById(`tab-${next.key}`)?.focus();
  };
  return (
    <>
      <div role="tablist" aria-label="Kind of trip" onKeyDown={move}
        className="no-bar -mx-5 flex gap-1.5 overflow-x-auto px-5 py-1.5 md:mx-auto md:w-fit md:flex-wrap md:justify-center md:rounded-2xl md:border md:border-line md:bg-abyss/75 md:p-1.5 md:backdrop-blur-md">
        {groups.map((g) => {
          const active = g.key === on;
          return (
            <button key={g.key} id={`tab-${g.key}`} role="tab" type="button" aria-selected={active} aria-controls="trip-panel" tabIndex={active ? 0 : -1} onClick={() => setOn(g.key)}
              style={tint(kindTint(g.key))}
              className={`relative inline-flex min-h-11 shrink-0 items-center rounded-xl px-4 text-[0.9375rem] font-medium transition-colors ${active ? "text-ink" : "border border-line bg-abyss/60 text-frost/85 hover:border-(--tint)/50 hover:text-frost md:border-transparent md:bg-transparent md:hover:bg-frost/6"}`}>
              {active && <motion.span layoutId="tab" className="absolute inset-0 -z-0 rounded-xl bg-(--tint) shadow-sm" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
              <span className="relative inline-flex items-center gap-2">
                {!active && <span aria-hidden="true" className="size-1.5 rounded-full bg-(--tint)" />}
                <span>{g.name}</span>
                <span className={`text-xs font-semibold tabular-nums ${active ? "text-ink/75" : "text-haze"}`}>{g.count}</span>
              </span>
            </button>
          );
        })}
      </div>
      <div id="trip-panel" role="tabpanel" aria-labelledby={`tab-${on}`} className="mt-8">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={on} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}>
            {groups.find((g) => g.key === on)!.cards}
          </motion.div>
        </AnimatePresence>
      </div>
    </>
  );
}
