import { z } from "zod";
import { answer, type ChatReply } from "@/lib/chat";
import { rupees } from "@/lib/format";
import { giftRule, isLeft } from "@/lib/offers";
import { getBranches, getHotels, getOffers, getTours } from "@/lib/queries";

const Body = z.object({ messages: z.array(z.object({ role: z.enum(["user", "bot"]), text: z.string().trim().min(1).max(2000) })).min(1).max(40) })
  .refine((b) => { const last = b.messages.at(-1); return last?.role === "user" && last.text.length <= 500; });
const reply = (body: ChatReply | { error: string }, status = 200) => Response.json(body, { status, headers: { "cache-control": "no-store" } });

/**
 * Answers one chat message.
 * To connect an AI service: replace the `answer(...)` call, keep its key in .env, and return the same ChatReply shape.
 * Add a limit per visitor at the same time, because each message will then cost money.
 */
export async function POST(request: Request) {
  const body = Body.safeParse(await request.json().catch(() => null));
  if (!body.success) return reply({ error: "Send one question of up to 500 letters." }, 400);
  try {
    const [tours, branches, hotels, offers] = await Promise.all([getTours(), getBranches(), getHotels(), getOffers()]), o = offers.findLast((x) => isLeft(x.gift)), g = o?.gift;
    return reply(answer(body.data.messages, { tours, branches, hotels, gift: o && g ? { title: o.title, name: g.name, rule: giftRule(g, rupees), left: g.left } : undefined }));
  } catch (e) {
    console.error("Chat:", e instanceof Error ? e.message : e);
    return reply({ error: "Tuki is resting." }, 503);
  }
}
