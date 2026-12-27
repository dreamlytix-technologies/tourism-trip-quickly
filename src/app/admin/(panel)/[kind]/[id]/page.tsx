import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CONTENT_FORM, ContentFields } from "@/components/admin/content-fields";
import { AdminForm } from "@/components/admin/form";
import { Card, Title } from "@/components/admin/parts";
import { db } from "@/db/client";
import { pageFor } from "@/lib/admin/access";
import { CONTENT, getContent, isBuiltIn, isContent } from "@/lib/admin/content";
import { contentRemove, contentSave } from "../../../actions";

export async function generateMetadata({ params }: PageProps<"/admin/[kind]/[id]">): Promise<Metadata> { const { kind, id } = await params; return { title: isContent(kind) ? `${id === "new" ? "Add" : "Edit"} ${CONTENT[kind].one}` : "Not found" }; }
export default async function Edit({ params }: PageProps<"/admin/[kind]/[id]">) {
  await pageFor("admin");
  const { kind, id } = await params;
  if (!isContent(kind)) notFound();
  const k = CONTENT[kind], isNew = id === "new", row = isNew ? null : await getContent(db(), kind, id);
  if (!isNew && !row) notFound();
  return (
    <>
      <Title back={[`/admin/${kind}`, k.many]}>{isNew ? `Add ${k.one}` : k.title(row!)}</Title>
      <Card>
        <AdminForm action={contentSave.bind(null, kind, isNew ? null : id)} submit={isNew ? `Add ${k.one}` : "Save"} className={CONTENT_FORM}>
          <ContentFields kind={kind} row={row} />
        </AdminForm>
      </Card>
      {!isNew && !isBuiltIn(kind, id) && <div className="mt-6"><AdminForm action={contentRemove.bind(null, kind, id)} plain confirm={`Remove this ${k.one}? This cannot be undone.`}><button className="btn btn-line justify-self-start text-bad">Remove this {k.one}</button></AdminForm></div>}
    </>
  );
}
