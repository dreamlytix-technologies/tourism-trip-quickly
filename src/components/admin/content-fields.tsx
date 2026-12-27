import { asc } from "drizzle-orm";
import { db } from "@/db/client";
import { tour } from "@/db/schema";
import { CONTENT, startValue, type ContentKey, type Field as Described, type Row } from "@/lib/admin/content";
import { todayInIndia } from "@/lib/dates";
import { Field, FieldError, Tick } from "./form";
import { Photos } from "./lists";

/** The layout of a content form: two boxes in a row where there is room. */
export const CONTENT_FORM = "grid gap-4 sm:grid-cols-2 [&>*:nth-last-child(-n+2)]:sm:col-span-2";
/** The boxes for one kind of content, for adding (`row` is null) and for changing. */
export async function ContentFields({ kind, row }: { kind: ContentKey; row: Row | null }) {
  const k = CONTENT[kind], tours = k.fields.some((f) => f.kind === "tours") ? await db().select({ slug: tour.slug, title: tour.title, days: tour.days }).from(tour).orderBy(asc(tour.title), asc(tour.days)) : [];
  const show = (f: Described) => {
    const v = startValue(f, row), wide = f.wide ? "sm:col-span-2" : "";
    if (f.kind === "photos") return <div key={f.name} className={wide}><Photos name={f.name} label={f.label} hint={f.hint} photos={v as string[]} many /></div>;
    if (f.kind === "tours") return (
      <fieldset key={f.name} className={wide}><legend className="mb-2 text-sm font-semibold">{f.label}</legend><FieldError name={f.name} />
        <div tabIndex={0} role="group" aria-label="Tours" className="flex max-h-80 flex-wrap gap-2 overflow-y-auto rounded-xl border border-line p-3">{tours.map((t) => <Tick key={t.slug} name={f.name} value={t.slug} label={`${t.title}, ${t.days} days`} on={v.includes(t.slug)} />)}</div>
      </fieldset>
    );
    const start = f.kind === "date" && !row && !f.optional ? todayInIndia() : (v as string);
    return <Field key={f.name} name={f.name} label={f.label} hint={f.hint} optional={f.optional} className={wide} defaultValue={start} choices={f.choices}
      rows={f.kind === "long" ? 5 : f.kind === "lines" || f.kind === "phones" ? 4 : undefined} type={f.kind === "date" ? "date" : "text"} inputMode={f.kind === "money" ? "decimal" : f.kind === "number" ? "numeric" : undefined} />;
  };
  return <>{k.fields.map(show)}</>;
}
