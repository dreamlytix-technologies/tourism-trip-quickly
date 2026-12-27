import { createHash } from "node:crypto";
import { headers } from "next/headers";

/** A visitor's address, hashed so the address itself is never stored. */
export async function visitorHash() {
  const h = await headers();
  const ip = h.get("x-real-ip") || h.get("x-forwarded-for")?.split(",").at(-1)?.trim() || "unknown"; // Set by the host. A visitor can only add earlier entries.
  return createHash("sha256").update(`${process.env.ENQUIRY_SALT}${ip}`).digest("hex");
}
