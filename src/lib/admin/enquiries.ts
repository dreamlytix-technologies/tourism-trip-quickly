import { and, desc, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { enquiry } from "@/db/schema";
import { record } from "./audit";
import { optional, toPhone } from "./fields";
import { Refused, type Db, type Person } from "./types";

export const ENQUIRY_STATUS = { new: "New", contacted: "Contacted", closed: "Closed" } as const;
export type EnquiryStatus = keyof typeof ENQUIRY_STATUS;
export const isStatus = (v: unknown): v is EnquiryStatus => typeof v === "string" && Object.hasOwn(ENQUIRY_STATUS, v);
export const PAGE = 30;

export async function listEnquiries(db: Db, o: { status: EnquiryStatus; page?: number }) {
  const where = eq(enquiry.status, o.status);
  const page = Math.max(1, o.page ?? 1);
  const [rows, total, counts] = await Promise.all([
    db.select().from(enquiry).where(where).orderBy(desc(enquiry.createdAt), desc(enquiry.id)).limit(PAGE).offset((page - 1) * PAGE), db.$count(enquiry, where),
    db.select({ status: enquiry.status, n: sql<number>`count(*)::int` }).from(enquiry).groupBy(enquiry.status),
  ]);
  return { rows, total, pages: Math.max(1, Math.ceil(total / PAGE)), page, counts: Object.fromEntries(counts.map((c) => [c.status, c.n])) as Partial<Record<EnquiryStatus, number>> };
}

export async function saveEnquiryState(db: Db, who: Person, id: number, form: FormData) {
  // Without a status only the note is saved, so an old page cannot move an enquiry back.
  const { status: to, note } = z.object({ status: z.enum(["new", "contacted", "closed"], "Choose one.").optional(), note: optional(2000) }).parse({ status: form.get("status") ?? undefined, note: form.get("note") ?? undefined });
  await db.transaction(async (tx) => {
    const [old] = await tx.select().from(enquiry).where(eq(enquiry.id, id)).for("update");
    if (!old) throw new Refused("This enquiry no longer exists.");
    const status = to ?? old.status;
    if (old.status === status && old.note === note) return;
    await tx.update(enquiry).set({ status, note }).where(and(eq(enquiry.id, id)));
    // The customer's name and number stay out of the log.
    if (old.status !== status) await record(tx, who, "enquiries", `Moved enquiry ${id} to ${ENQUIRY_STATUS[status]}`, { link: `/admin?status=${status}` });
  });
}
/** The number with its country code, for call and WhatsApp links. Numbers from elsewhere already have one. */
export const dial = (phone: string) => toPhone(phone) ?? phone.replace(/\D/g, "");
