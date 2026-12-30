"use client";
import { useSyncExternalStore } from "react";
import { longDate } from "@/lib/dates";

const tick = (changed: () => void) => { const t = setInterval(changed, 1000); return () => clearInterval(t); };
/** Whole minutes until the end of a day in India. */
const minutesTo = (day: string) => Math.max(0, Math.ceil((Date.parse(`${day}T23:59:59+05:30`) - Date.now()) / 60_000));

/** Time left in an offer. The page itself is kept for a few minutes, so the numbers are only filled in by the browser. */
export function Countdown({ endsOn }: { endsOn: string }) {
  const left = useSyncExternalStore(tick, () => minutesTo(endsOn), () => null);
  const parts = [[left === null ? null : Math.floor(left / 1440), "days"], [left === null ? null : Math.floor(left / 60) % 24, "hours"], [left === null ? null : left % 60, "minutes"]] as const;
  return (
    <div>
      <p className="text-sm font-semibold">Ends {longDate(endsOn)}</p>
      <div aria-hidden="true" className="mt-1.5 flex gap-1.5">
        {parts.map(([n, unit]) => <span key={unit} className="grid min-w-15 justify-items-center rounded-lg bg-ink px-2 py-1.5 leading-none text-white"><strong className="display text-2xl tabular-nums">{n === null ? "–" : String(n).padStart(2, "0")}</strong><span className="mt-0.5 text-xs">{unit}</span></span>)}
      </div>
    </div>
  );
}
