import Image from "next/image";
import Link from "next/link";
import { AdminForm, Field } from "@/components/admin/form";
import { Back, Check, Close, Pin, Roll } from "@/components/shell/icons";
import { dial } from "@/lib/admin/enquiries";
import { tint, type Tint } from "@/lib/tints";
/** The lists on a page, each with its count. They sit in the coloured band, so the data starts high on the screen. */
export const Tabs = ({ label, items }: { label: string; items: { href: string; name: string; count: number; color: Tint; on: boolean }[] }) => (
  <nav aria-label={label} className={`grid w-full gap-1 rounded-2xl bg-abyss p-1.5 shadow-(--shadow-card) sm:flex sm:w-auto ${items.length % 2 === 0 ? "grid-cols-2" : "grid-cols-[repeat(3,auto)]"}`}>
    {items.map((t) => (
      <Link key={t.href} href={t.href} aria-current={t.on ? "page" : undefined} style={tint(t.color)}
        className="group/tab flex min-h-11 items-center justify-center gap-x-2 rounded-xl px-1 text-sm font-semibold whitespace-nowrap text-haze max-[23rem]:flex-col max-[23rem]:py-1.5 transition-colors hover:bg-(--tint)/25 hover:text-frost aria-[current]:bg-(--tint) aria-[current]:text-ink sm:px-4 sm:text-[0.9375rem]">
        {t.name} <span className="min-w-6 rounded-full bg-frost/10 px-1.5 text-center text-xs leading-6 text-frost tabular-nums group-aria-[current]/tab:bg-white/70 group-aria-[current]/tab:text-ink max-sm:min-w-5 max-sm:leading-5">{t.count}</span>
      </Link>
    ))}
  </nav>
);
/** The slim coloured band at the top. The section's view of the 3D world shows through on the right. */
export const Title = ({ children, back, action, note, tabs }: { children: React.ReactNode; back?: [href: string, name: string]; action?: React.ReactNode; note?: React.ReactNode; tabs?: React.ReactNode }) => (
  <header className="tile relative isolate mb-5 overflow-hidden rounded-3xl">
    <div aria-hidden="true" className="absolute inset-y-0 right-0 -z-10 w-1/2 bg-(image:--view) bg-cover bg-center [mask-image:linear-gradient(90deg,transparent,black_65%)] max-sm:hidden" />
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 p-4 sm:min-h-24 sm:px-6">
      <div className={`min-w-0 ${tabs ? "mr-auto" : "sm:max-w-[58%]"}`}>
        {back && <Link href={back[0]} className="link mb-1 inline-flex items-center gap-1 text-sm font-semibold"><Back />{back[1]}</Link>}
        <h1 className="display text-2xl break-words sm:text-3xl">{children}</h1>
        {note && <div className="mt-1 text-sm leading-snug">{note}</div>}
      </div>
      {/* Until there is room for one line, the button stays beside the title and the tabs go below. */}
      {tabs && <div className={`max-sm:w-full ${action ? "max-xl:order-last" : ""}`}>{tabs}</div>}
      {action}
    </div>
  </header>
);
export const Card = ({ title, note, children, id }: { title?: string; note?: React.ReactNode; children: React.ReactNode; id?: string }) => (
  <section aria-labelledby={title && id} className="rounded-2xl border border-line bg-abyss p-4 shadow-(--shadow-card) sm:p-6">
    {title && <h2 id={id} className="display mb-1.5 text-2xl">{title}</h2>}
    {note && <p className="mb-4 text-sm text-haze">{note}</p>}
    {children}
  </section>
);
/** Items side by side. With photos, two fit across a phone; text needs the full width there. */
export const Cards = ({ photos, children }: { photos?: boolean; children: React.ReactNode }) => (
  <ul className={`grid gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-3 2xl:grid-cols-4 min-[120rem]:grid-cols-5 ${photos ? "grid-cols-2" : ""}`}>{children}</ul>
);
/** One item. The whole card opens it. Leave `photo` out for things that never have one. */
export const ItemCard = ({ href, title, note, photo, badge, foot }: { href: string; title: string; note?: React.ReactNode; photo?: string | null; badge?: React.ReactNode; foot?: React.ReactNode }) => (
  <li className="min-w-0">
    <Link href={href} className="group flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-abyss shadow-(--shadow-card) transition-[border-color,box-shadow] hover:border-(--tint) hover:shadow-(--shadow-hover)">
      {photo !== undefined ? (
        <span className="relative block aspect-[3/2] shrink-0 overflow-hidden bg-(--tint)/35">
          {photo ? <Image src={photo} alt="" fill sizes="(min-width: 120rem) 20vw, (min-width: 96rem) 22vw, (min-width: 80rem) 28vw, 46vw" className="object-cover" /> : <span className="grid h-full place-items-center text-sm font-semibold">No photo yet</span>}
          {badge && <span className="absolute top-2 left-2">{badge}</span>}
        </span>
      ) : <span aria-hidden="true" className="h-2 shrink-0 bg-(--tint)" />}
      <span className="flex flex-1 flex-col p-3 sm:p-4">
        <strong className="leading-snug font-semibold break-words sm:text-lg">{title}</strong>
        {note && <span className="mt-1 text-sm leading-snug text-haze">{note}</span>}
        {foot && <span className="mt-auto pt-2.5 text-lg font-semibold tabular-nums">{foot}</span>}
      </span>
    </Link>
  </li>
);
export const BRANCH_KIND = { head: "Head office", corporate: "Corporate office", branch: "Branch", international: "Branch" } as const;
/** The branch a person works at, made to stand out. `small` is for the top bar on phones. */
export const MyBranch = ({ at, small }: { at: { name: string; kind: keyof typeof BRANCH_KIND } | null; small?: boolean }) => small ? (
  <p className="flex min-w-0 items-center gap-1.5 rounded-full bg-marigold px-3 py-1.5 text-sm font-semibold text-ink"><Pin className="shrink-0" /><span className="sr-only">Your branch: </span><span className="truncate">{at?.name ?? "No branch"}</span></p>
) : (
  <div className="flex items-center gap-3 rounded-2xl bg-marigold px-3 py-2.5 text-ink">
    <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-white/55 text-lg"><Pin /></span>
    <p className="min-w-0 leading-tight"><span className="sr-only">Your branch: </span><strong className="display block text-lg break-words">{at?.name ?? "No branch yet"}</strong><span className="text-sm">{at ? BRANCH_KIND[at.kind] : "Ask an admin to set it"}</span></p>
  </div>
);
/** Enquiries, bookings and people as a table. It slides sideways inside its own box when it is too wide. On a phone each row becomes a block, with the column names beside the values. The last column holds the row's form, if there is one. */
export function DataTable<C extends string>({ label, columns, flat, last, rows }: { label: string; columns: readonly C[]; /** Inside a card, so without a box of its own. */ flat?: boolean; /** The name of the last column, when it holds something small instead of the note form. */ last?: string; rows: { id: number | string; color: Tint; cells: Record<C, React.ReactNode>; form?: React.ReactNode }[] }) {
  return (
    <div role="region" aria-label={label} tabIndex={0} className={`relative overflow-x-auto ${flat ? "" : "rounded-2xl border border-line bg-abyss shadow-(--shadow-card)"}`}>
      <table role="table" className={`w-full text-left text-sm max-md:block ${columns.length > 4 ? "md:min-w-[60rem]" : "md:min-w-[52rem]"}`}>
        <thead role="rowgroup" className="bg-(--tint)/35 max-md:sr-only">
          <tr role="row">{[...columns, ...(rows.some((r) => r.form) ? [last ?? "Office Staff note and next step"] : [])].map((c) => <th key={c} role="columnheader" scope="col" className="px-3 py-3 font-semibold whitespace-nowrap first:pl-5 last:pr-5">{c}</th>)}</tr>
        </thead>
        <tbody role="rowgroup" className="max-md:block">
          {rows.map((r) => (
            <tr key={r.id} role="row" style={tint(r.color)} className="border-t border-line align-top max-md:block max-md:border-t-8 max-md:p-4 max-md:first:border-t-0">
              {columns.map((c) => (
                <td key={c} role="cell" className="px-3 py-4 first:pl-5 max-md:grid max-md:grid-cols-[6rem_1fr] max-md:gap-3 max-md:p-0 max-md:py-1.5 max-md:first:pl-0">
                  <span aria-hidden="true" className="text-haze md:hidden">{c}</span><div className="min-w-0">{r.cells[c]}</div>
                </td>
              ))}
              {r.form && <td role="cell" className={`px-3 py-4 pr-5 max-md:block max-md:p-0 max-md:pt-3 ${last ? "" : "md:w-68"}`}>{r.form}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
/** How a step looks: forward is green, one that undoes someone's plans is red, the rest are plain. */
const STEP = {
  go: ["border-transparent bg-leaf text-ink hover:brightness-95", Check], end: ["border-line hover:border-edge hover:bg-frost/5", Check],
  stop: ["border-bad/30 text-bad hover:border-bad hover:bg-bad/8", Close], back: ["border-line hover:border-edge hover:bg-frost/5", Roll],
} as const;
export type Step = readonly [status: string, text: string, look: keyof typeof STEP];
/** The form in a table row: the note with Save inside its box, then a button for each next step. A step saves the note too. */
export const RowForm = ({ action, who, reader, note, steps }: { action: React.ComponentProps<typeof AdminForm>["action"]; who: string; /** Who never sees the note. */ reader: string; note: string | null; steps: readonly Step[] }) => (
  <AdminForm action={action} className="relative grid gap-2 [&_input]:h-11! [&_input]:rounded-xl! [&_input]:py-0! [&_input]:pr-16! [&_input]:pl-3! md:[&_input]:text-sm! [&_label]:sr-only">
    <Field name="note" label="Office Staff note" hint={`the ${reader} never sees this`} placeholder="Note for office staff" defaultValue={note ?? ""} maxLength={2000} />
    <button className="absolute top-1 right-1 h-9 rounded-lg px-3 text-sm font-semibold text-ion transition-colors hover:bg-ion/12">Save<span className="sr-only"> the note for {who}</span></button>
    <div className="flex gap-2">
      {steps.map(([to, text, look]) => {
        const [style, Icon] = STEP[look];
        return <button key={to} name="status" value={to} className={`flex min-h-10 flex-auto items-center justify-center gap-1.5 rounded-xl border px-2.5 text-sm font-semibold whitespace-nowrap transition ${style}`}><Icon className="shrink-0" /><span>{text}<span className="sr-only"> {who}</span></span></button>;
      })}
    </div>
  </AdminForm>
);
/** Someone's name, number and email. */
export const Contact = ({ name, phone, email }: { name: string; phone: string; email: string | null }) => (
  <>
    <strong className="font-semibold break-words">{name}</strong>
    <a href={`tel:+${dial(phone)}`} className="link block w-fit whitespace-nowrap">{phone}</a>
    {email && <span className="block [overflow-wrap:anywhere] text-haze">{email}</span>}
  </>
);
export const None = ({ children = "None" }: { children?: string }) => <span className="text-haze">{children}</span>;
export const Message = ({ children }: { children: string | null }) => (children ? <span className="block max-w-xs break-words whitespace-pre-line">{children}</span> : <None />);
const TONE = { good: "bg-teal", wait: "bg-marigold", off: "bg-frost/15 !text-frost" } as const;
export const Badge = ({ tone, children }: { tone: keyof typeof TONE; children: React.ReactNode }) => <span className={`inline-block shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap text-ink ${TONE[tone]}`}>{children}</span>;
/** Date and time in India. */
export const When = ({ at }: { at: Date }) => <time dateTime={at.toISOString()}>{new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" }).format(at)}</time>;
