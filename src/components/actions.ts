"use server";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { db } from "@/db/client";
import { enquirySchema, saveEnquiry } from "@/lib/enquiry";
import { visitorHash } from "@/lib/visitor";

export type EnquiryState = { status: "idle" | "sent" | "error"; message?: string; errors?: Record<string, string[] | undefined>; values?: Record<string, string> };

export async function submitEnquiry(_: EnquiryState, form: FormData): Promise<EnquiryState> {
  const values = Object.fromEntries([...form].filter((e): e is [string, string] => typeof e[1] === "string" && !e[0].startsWith("$")));
  if (values.website) return { status: "sent" }; // Hidden field: only bots fill it.
  const parsed = enquirySchema.safeParse({ ...values, submissionId: values.submissionId || randomUUID() });
  if (!parsed.success) return { status: "error", message: "Check the marked fields and send again.", errors: z.flattenError(parsed.error).fieldErrors, values };
  try {
    const r = await saveEnquiry(db(), parsed.data, await visitorHash());
    if (!r.ok) return { status: "error", message: "You have sent several enquiries in the last hour. Please call or WhatsApp us instead.", values };
    return { status: "sent" };
  } catch (e) {
    console.error("Enquiry not saved", e);
    return { status: "error", message: "Your enquiry was not saved. Try again, or call or WhatsApp us.", values };
  }
}
