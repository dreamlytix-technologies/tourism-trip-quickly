"use client";
import { useState } from "react";
import { Field } from "@/components/admin/form";
import type { Bookable } from "@/lib/booking";
import { longDate } from "@/lib/dates";
import { plural, rupees } from "@/lib/format";
import { priceEach } from "@/lib/price-each";

const LEVEL = "sm:row-span-3 sm:grid sm:grid-rows-subgrid [&>label]:self-end";

/** The booking form's boxes, with the price worked out as people type. The server works it out again. */
export function BookingFields({ tour: t, most, first, last, branches, name, phone, payFirst }: { tour: Bookable; most: number; first: string; last: string; branches: string[]; name: string; phone: string; payFirst: string }) {
  const [date, setDate] = useState(t.dates[0]?.date ?? ""), [typed, setTyped] = useState("2");
  const people = /^\d+$/.test(typed.trim()) ? Number(typed) : 0, good = people >= 1 && people <= most;
  const each = good ? priceEach(t, people, t.dates.find((d) => d.date === date)?.pricePaise) : null;
  return (
    <>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2" onChange={(e) => { const i = e.target as unknown as HTMLInputElement; if (i.name === "date") setDate(i.value); if (i.name === "travellers") setTyped(i.value); }}>
        {t.dates.length ? <Field name="date" label="Departure date" choices={t.dates.map((d) => [d.date, longDate(d.date)])} defaultValue={date} /> : <Field name="date" label="When do you want to start?" type="date" min={first} max={last} />}
        <Field name="travellers" label="Travellers" type="number" inputMode="numeric" min={1} max={most} defaultValue="2" />
      </div>
      <Field name="name" label="Your name" autoComplete="name" maxLength={80} defaultValue={name} />
      {/* Label, box and error share rows, so the two boxes stay level when a label wraps or one has an error. */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:grid-rows-[auto_auto_auto] sm:gap-y-0">
        <Field className={LEVEL} name="phone" label="Phone number" hint="we call this to confirm" type="tel" autoComplete="tel" defaultValue={phone} />
        <Field className={LEVEL} name="branch" label="Nearest branch" choices={[["", "Choose a branch"], ...branches.map((b): [string, string] => [b, b])]} />
      </div>
      <Field name="message" label="Anything we should know?" optional hint="children's ages, food, pick-up" rows={3} maxLength={1000} />
      <div role="status" className="rounded-2xl border border-line bg-ion/8 p-5">
        {!good ? <p>Enter 1 to {most} travellers to see the price. For a bigger group, please call us.</p> : each === null ? <p className="font-semibold">We will tell you the price for {plural(people, "person", "people")} when we call.</p> : (
          <>
            <p className="flex flex-wrap items-baseline justify-between gap-x-4"><span>{plural(people, "traveller")}, {rupees(each)} each</span><strong className="display text-3xl tabular-nums">{rupees(each * people)}</strong></p>
            <p className="mt-1 text-sm text-haze">{payFirst}</p>
          </>
        )}
      </div>
    </>
  );
}
