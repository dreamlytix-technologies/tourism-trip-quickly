import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CONTENT_FORM, ContentFields } from "@/components/admin/content-fields";
import { AdminForm } from "@/components/admin/form";
import { FormPopup, PopupButton } from "@/components/admin/form-popup";
import { Cards, ItemCard, Title } from "@/components/admin/parts";
import { db } from "@/db/client";
import { pageFor } from "@/lib/admin/access";
import { CONTENT, idOf, isContent, listContent } from "@/lib/admin/content";
import { contentSave } from "../../actions";

export async function generateMetadata({ params }: PageProps<"/admin/[kind]">): Promise<Metadata> { const { kind } = await params; return { title: isContent(kind) ? CONTENT[kind].many : "Not found" }; }
export default async function List({ params, searchParams }: PageProps<"/admin/[kind]">) {
  await pageFor("admin");
  const { kind } = await params;
  if (!isContent(kind)) notFound();
  const k = CONTENT[kind], rows = await listContent(db(), kind), { added } = await searchParams, pictured = k.fields.some((f) => f.kind === "photos"), add = `Add ${/^[aeiou]/.test(k.one) ? "an" : "a"} ${k.one}`;
  return (
    <>
      <Title action={<PopupButton id={kind} className="btn btn-main">{add}</PopupButton>} note={<>{k.about} <a href={k.page} target="_blank" className="link font-semibold whitespace-nowrap">See the page</a></>}>{k.many}</Title>
      {/* A new item changes the key, which closes the popup and empties its form. */}
      <FormPopup key={rows.length} id={kind} title={add} wide>
        <AdminForm action={contentSave.bind(null, kind, null)} submit={`Add ${k.one}`} className={CONTENT_FORM}><ContentFields kind={kind} row={null} /></AdminForm>
      </FormPopup>
      {added && <p role="status" className="mb-4 rounded-xl border border-ion/45 bg-ion/12 p-3 text-sm font-medium">Added. The website is up to date.</p>}
      {rows.length === 0 ? <p className="rounded-2xl border border-line bg-abyss p-5">Nothing here yet.</p> : (
        <Cards photos={pictured}>{rows.map((r) => <ItemCard key={idOf(r)} href={`/admin/${kind}/${idOf(r)}`} title={k.title(r)} note={k.note(r)} photo={pictured ? ((r.images as string[])[0] ?? null) : undefined} />)}</Cards>
      )}
    </>
  );
}
