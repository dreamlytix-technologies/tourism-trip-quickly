import { desc } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { Title, When } from "@/components/admin/parts";
import { db } from "@/db/client";
import { audit } from "@/db/schema";
import { pageFor } from "@/lib/admin/access";
import { rupees } from "@/lib/format";

export const metadata: Metadata = { title: "Change log" };
const SIZE = 50, NAMES: Record<string, string> = { listPaise: "Usual price", salePaise: "Selling price", taxPaise: "Tax", pricePaise: "Own price", groupPrices: "Group prices", seatsTotal: "Seats", open: "On the site" };
const show = (k: string, v: unknown): string => v == null ? "none" : typeof v === "boolean" ? (v ? "yes" : "no") : Array.isArray(v) ? v.map((g: { people: number; paise: number }) => `${g.people} people ${rupees(g.paise)}`).join(", ") || "none" : k.endsWith("Paise") ? rupees(Number(v)) : String(v);
export default async function Log({ searchParams }: PageProps<"/admin/log">) {
  await pageFor("admin");
  const page = Math.min(10_000, Math.max(1, Math.floor(Number((await searchParams).page)) || 1)), rows = await db().select().from(audit).orderBy(desc(audit.id)).limit(SIZE + 1).offset((page - 1) * SIZE);
  return (
    <>
      <Title note="Who changed what, newest first.">Change log</Title>
      {rows.length === 0 && <p>No changes yet.</p>}
      <ul className="overflow-hidden rounded-2xl border border-line bg-abyss shadow-(--shadow-card) empty:hidden">
        {rows.slice(0, SIZE).map((r) => (
          <li key={r.id} className="border-b border-line px-4 py-3 last:border-b-0">
            <p>{r.link ? <Link href={r.link} className="link font-medium">{r.summary}</Link> : <span className="font-medium">{r.summary}</span>}</p>
            {r.changes && <ul className="mt-1 text-sm">{Object.entries(r.changes).map(([k, [a, b]]) => <li key={k}>{NAMES[k] ?? k}: {show(k, a)} to <strong>{show(k, b)}</strong></li>)}</ul>}
            <p className="mt-0.5 text-sm text-haze">{r.userName}, <When at={r.createdAt} /></p>
          </li>
        ))}
      </ul>
      <nav aria-label="Pages" className="mt-6 flex gap-3">{page > 1 && <Link className="btn btn-line" href={`/admin/log?page=${page - 1}`}>Newer</Link>}{rows.length > SIZE && <Link className="btn btn-line" href={`/admin/log?page=${page + 1}`}>Older</Link>}</nav>
    </>
  );
}
