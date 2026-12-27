import { and, eq, gt, sql } from "drizzle-orm";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import { z } from "zod";
import { enquiry } from "@/db/schema";
import type * as schema from "@/db/schema";

const blank = (v: unknown) => (typeof v === "string" && v.trim() === "" ? undefined : v);

export const enquirySchema = z.object({
  submissionId: z.uuid(),
  name: z.string({ error: "Enter your name." }).trim().min(2, "Enter your name.").max(80, "Use 80 characters or fewer."),
  phone: z.string({ error: "Enter your phone number." }).trim()
    .regex(/^[+\d\s()-]+$/, "Use digits only, for example 98765 43210.")
    .transform((v) => v.replace(/[^\d+]/g, "").replace(/^00/, "+"))
    .refine((v) => /^(\+?91|0)?[6-9]\d{9}$/.test(v) || /^(\+?88)?01[3-9]\d{8}$/.test(v) || /^\+[1-9]\d{7,14}$/.test(v),
      "Check the number. Outside India and Bangladesh, start with + and the country code."),
  email: z.preprocess(blank, z.email("Check the email address.").max(120).optional()),
  travellers: z.preprocess(blank, z.coerce.number("Enter a number.").int().min(1, "Enter 1 or more.").max(200, "For over 200 people, please call us.").optional()),
  branch: z.string({ error: "Choose a branch." }).trim().min(1, "Choose a branch.").max(60),
  subject: z.preprocess(blank, z.string().max(140).optional()),
  message: z.preprocess(blank, z.string().trim().max(2000, "Use 2,000 characters or fewer.").optional()),
  source: z.string().max(120),
});
export type EnquiryInput = z.output<typeof enquirySchema>;

/** Per hour. The address limit is loose because many phones share one mobile network address. */
export const LIMITS = { phone: 5, address: 30 };
type Db = PgDatabase<PgQueryResultHKT, typeof schema>;

export async function saveEnquiry(db: Db, input: EnquiryInput, ipHash: string, now = new Date()) {
  return db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(7142736)`); // One at a time, so parallel requests cannot slip past the limits.
    const done = await tx.select({ id: enquiry.id }).from(enquiry).where(eq(enquiry.submissionId, input.submissionId)).limit(1);
    if (done.length) return { ok: true } as const;
    const since = gt(enquiry.createdAt, new Date(now.getTime() - 3_600_000));
    const [byPhone, byAddress] = [await tx.$count(enquiry, and(since, eq(enquiry.phone, input.phone))), await tx.$count(enquiry, and(since, eq(enquiry.ipHash, ipHash)))];
    if (byPhone >= LIMITS.phone || byAddress >= LIMITS.address) return { ok: false, reason: "rate" } as const;
    await tx.insert(enquiry).values({ ...input, ipHash, createdAt: now });
    return { ok: true } as const;
  });
}
