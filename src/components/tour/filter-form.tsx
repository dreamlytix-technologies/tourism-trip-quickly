"use client";
import { useEffect, useRef, useState } from "react";
import type { Side } from "@/lib/areas";
import { monthName } from "@/lib/dates";
import { rupees } from "@/lib/format";
import { BUDGETS, type Filters } from "@/lib/search";
import { kindTint } from "@/lib/tints";
import { Dropdown } from "../shell/dropdown";
import { SearchIcon } from "../shell/icons";

/** Nothing is searched until Search is pressed. The search is then kept in the address, so it can be shared. */
export function FilterForm({ side, filters: f, kinds, months }: { side: Side; filters: Filters; kinds: [string, string][]; months: string[] }) {
  const place = useRef<HTMLInputElement>(null), asked = JSON.stringify(f), now = { category: f.category ?? "", budget: f.budget?.toString() ?? "", month: f.month ?? "" };
  const [picks, setPicks] = useState(now), [shown, setShown] = useState(asked);
  // Follow the address when it changes: a search, the Back button or "Clear search".
  if (shown !== asked) { setShown(asked); setPicks(now); }
  useEffect(() => { place.current!.value = (JSON.parse(asked) as Filters).q; }, [asked]);
  const pick = (name: keyof typeof now) => (value: string) => setPicks((p) => ({ ...p, [name]: value }));
  /** Anything else in the search stays, such as a length of trip chosen in the chat. */
  const search = () => {
    const next = { ...f, q: place.current!.value.trim(), ...picks }, q = new URLSearchParams();
    for (const [k, v] of Object.entries(next)) if (v && !(k === "sort" && v === "popular")) q.set(k, String(v));
    window.history.replaceState(null, "", q.size ? `?${q}` : window.location.pathname);
  };
  return (
    <form onSubmit={(e) => { e.preventDefault(); search(); }}
      className={`glass relative z-20 grid gap-4 rounded-2xl p-4 sm:grid-cols-2 sm:p-5 ${months.length ? "lg:grid-cols-[1.7fr_1fr_1fr_1fr_auto]" : "lg:grid-cols-[1.7fr_1fr_1fr_auto]"}`}>
      <div className="max-lg:col-span-full">
        <label htmlFor="f-q" className="mb-1.5 block text-sm font-medium text-haze">Place</label>
        <input ref={place} id="f-q" type="search" name="q" defaultValue={f.q} maxLength={80} placeholder={side === "national" ? "Kashmir, Goa, Kerala" : "Bali, Dubai, Nepal"} className="field" />
      </div>
      <Dropdown label="Kind of trip" name="category" value={picks.category} onPick={pick("category")} choices={[{ value: "", label: "Any kind" }, ...kinds.map(([value, label]) => ({ value, label, tint: kindTint(value) }))]} />
      <Dropdown label="Budget per person" name="budget" value={picks.budget} onPick={pick("budget")} choices={[{ value: "", label: "Any budget" }, ...BUDGETS.map((b) => ({ value: String(b), label: `Up to ${rupees(b * 100)}` }))]} />
      {months.length > 0 && <Dropdown label="Month" name="month" value={picks.month} onPick={pick("month")} choices={[{ value: "", label: "Any month" }, ...months.map((m) => ({ value: m, label: monthName(m) }))]} />}
      <button className={`btn btn-main self-end px-5 ${months.length ? "" : "sm:max-lg:col-span-full"}`}><SearchIcon />Search</button>
    </form>
  );
}
