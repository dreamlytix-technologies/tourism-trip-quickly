import type { Metadata } from "next";
import Link from "next/link";
import { Card, Contact, DataTable, Message, None, RowForm, Tabs, Title, When } from "@/components/admin/parts";
import { db } from "@/db/client";
import { pageFor } from "@/lib/admin/access";
import { ENQUIRY_STATUS, isStatus, listEnquiries } from "@/lib/admin/enquiries";
import { plural } from "@/lib/format";
import { enquirySave } from "../actions";

export const metadata: Metadata = { title: "Enquiries" };
const COLOR = { new: "coral", contacted: "marigold", closed: "leaf" } as const;
const COLUMNS = ["Customer", "Received & branch", "About", "Message"] as const;
/** Where an enquiry can go from each list. Every button saves the note too. Reopening is there for a wrong press. */
const NEXT = { new: [["contacted", "Mark as contacted", "go"], ["closed", "Close", "end"]], contacted: [["closed", "Close", "end"]], closed: [["contacted", "Reopen", "back"]] } as const;
export default async function Enquiries({ searchParams }: PageProps<"/admin">) {
  await pageFor();
  const p = await searchParams, status = isStatus(p.status) ? p.status : "new";
  const list = await listEnquiries(db(), { status, page: Math.min(10_000, Number(p.page) || 1) });
  const to = (page: number) => `/admin?${new URLSearchParams({ status, page: String(page) })}`;
  return (
    <>
      <Title note={list.counts.new ? `${plural(list.counts.new, "person is", "people are")} waiting for a reply.` : "No one is waiting for a reply."}
        tabs={<Tabs label="Enquiry lists" items={Object.entries(ENQUIRY_STATUS).map(([k, name]) => ({ href: `/admin?status=${k}`, name, count: list.counts[k as keyof typeof ENQUIRY_STATUS] ?? 0, color: COLOR[k as keyof typeof COLOR], on: k === status }))} />}>Enquiries</Title>
      {!list.rows.length && <Card><p>{status === "new" ? "No new enquiries. They appear here as soon as a visitor sends one." : `Nothing in ${ENQUIRY_STATUS[status]}.`}</p></Card>}
      {list.rows.length > 0 && <DataTable label="Enquiries table" columns={COLUMNS} rows={list.rows.map((e) => ({
        id: e.id, color: COLOR[e.status],
        cells: {
          Customer: <Contact name={e.name} phone={e.phone} email={e.email} />,
          "Received & branch": <><When at={e.createdAt} /><span className="block">{e.branch ? <strong className="font-semibold break-words">{e.branch}</strong> : <None>No branch chosen</None>}</span></>,
          About: e.subject || e.travellers ? <>{e.subject && <strong className="block font-semibold break-words">{e.subject}</strong>}{e.travellers && <span className="block text-haze">{plural(e.travellers, "person", "people")}</span>}</> : <None>Not said</None>,
          Message: <Message>{e.message}</Message>,
        },
        form: <RowForm action={enquirySave.bind(null, e.id)} who={e.name} reader="customer" note={e.note} steps={NEXT[e.status]} />,
      }))} />}
      {list.pages > 1 && <nav aria-label="Pages" className="mt-6 flex items-center gap-3">{list.page > 1 && <Link className="btn btn-line" href={to(list.page - 1)}>Newer</Link>}<span className="text-sm">Page {list.page} of {list.pages}</span>{list.page < list.pages && <Link className="btn btn-line" href={to(list.page + 1)}>Older</Link>}</nav>}
    </>
  );
}
