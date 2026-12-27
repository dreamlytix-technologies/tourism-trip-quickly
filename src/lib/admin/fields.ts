import { z } from "zod";
/** Turns what people type into what is stored. Shared by every admin form. */

export const line = (max: number, needed = "Fill this in.") => z.string({ error: needed }).trim().min(1, needed).max(max, `Use ${max} characters or fewer.`);
export const optional = (max: number) => z.string().trim().max(max, `Use ${max} characters or fewer.`).optional().transform((v) => v || null);
export const whole = (min: number, max: number) => z.string({ error: "Enter a number." }).trim().regex(/^\d+$/, "Enter a whole number.").transform(Number)
  .refine((n) => n >= min && n <= max, `Enter a number from ${min} to ${max}.`);
export const maybeWhole = (min: number, max: number) => z.string().trim().optional().transform((v) => v || null).pipe(z.union([z.null(), whole(min, max)], { error: `Enter a number from ${min} to ${max}, or leave it empty.` }));

/** "₹14,990" or "14990" to 1499000 paise. */
export const toPaise = (typed: string): number | null => {
  const m = /^(?:₹|rs\.?)?\s*(\d[\d,]*)(?:\.(\d{1,2}))?\s*(?:\/-)?$/i.exec(typed.trim());
  if (!m) return null;
  const paise = Number(m[1]!.replaceAll(",", "")) * 100 + Number((m[2] ?? "").padEnd(2, "0"));
  return paise <= 1_000_000_000 ? paise : null; // Up to one crore rupees.
};
export const fromPaise = (paise: number | null | undefined) => (paise == null ? "" : paise % 100 ? (paise / 100).toFixed(2) : String(paise / 100));
export const money = z.string({ error: "Enter a price." }).transform((v, ctx) => {
  const paise = toPaise(v);
  if (paise === null) { ctx.addIssue({ code: "custom", message: "Enter rupees, for example 14990." }); return z.NEVER; }
  return paise;
});
export const maybeMoney = z.string().optional().transform((v) => v?.trim() || null).pipe(z.union([z.null(), money], { error: "Enter rupees, for example 14990, or leave it empty." }));

/** One item per line. Empty lines are dropped. */
export const toLines = (typed: string) => typed.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
export const lines = (max = 60) => z.string().default("").transform(toLines).pipe(z.array(z.string().max(300, "Each line can have up to 300 characters.")).max(max, `Use ${max} lines or fewer.`));

export const date = z.string({ error: "Choose a date." }).regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a date.")
  .refine((v) => { const d = new Date(`${v}T00:00:00Z`); return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(v); }, "This date does not exist.");
export const maybeDate = z.string().optional().transform((v) => v || null).pipe(z.union([z.null(), date], { error: "Choose a date, or leave it empty." }));

const PICTURE = /^\/(uploads\/[0-9a-f-]{36}\.webp|media\/[\w./-]+\.(jpe?g|png|webp|avif))$/i;
export const picture = z.string().regex(PICTURE, "Upload this photo again.").refine((v) => !v.includes(".."), "Upload this photo again.");

/** "98765 43210, Rahul" on each line. Stored with the country code and no plus sign. */
export const toPhone = (typed: string) => {
  const n = typed.replace(/\D/g, "").replace(/^0+(?=[6-9]\d{9}$)/, "");
  return /^[6-9]\d{9}$/.test(n) ? `91${n}` : /^01[3-9]\d{8}$/.test(n) ? `88${n}` : /^(91[6-9]\d{9}|8801[3-9]\d{8})$/.test(n) ? n : null;
};
export const phones = z.string().default("").transform((v, ctx) => toLines(v).map((l) => {
  const [typed, ...rest] = l.split(","), number = toPhone(typed!), contact = rest.join(",").trim();
  if (!number) ctx.addIssue({ code: "custom", message: `Check the number: ${typed}` });
  return { number: number ?? "", ...(contact && { contact }) };
}));

/** The first message for each field. */
export const problems = (e: z.ZodError) => {
  const out: Record<string, string> = {};
  for (const i of e.issues) out[String(i.path[0] ?? "form")] ??= i.message;
  return out;
};
