"use client";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Chat, Close, Phone, Plane } from "@/components/shell/icons";
import type { ChatLink, ChatMessage, ChatReply, ChatTour } from "@/lib/chat";
import { SITE, tel, whatsapp } from "@/lib/site";
import { TINTS, tint } from "@/lib/tints";
import { Tuki } from "./tuki";

type Line = ChatMessage & { reply?: ChatReply };
const SAVED = "tuki-chat";
const START: [label: string, photo: string][] = [["Mountains", "kashmir-3.jpg"], ["Beaches", "andaman-1.jpg"], ["Temples", "varanasi-1.jpg"], ["Surprise me", "balicliff-1.jpg"]];
const ASK = ["Goa under ₹15,000", "Trips abroad", "How do I pay?", "Find a branch"];
const TROUBLE: ChatReply = { text: "I lost my signal. Please try again, or reach our team directly.", links: [{ label: "WhatsApp us", href: whatsapp("Hello Trip Quickly, I want to plan a trip."), as: "whatsapp" }, { label: "Call us", href: tel(SITE.phone), as: "call" }] };
const isWide = () => matchMedia("(min-width: 48rem)").matches;
function saved(): Line[] {
  try { const lines: unknown = JSON.parse(sessionStorage.getItem(SAVED) ?? "[]"); return Array.isArray(lines) ? lines.filter((l) => typeof l?.text === "string" && (l.role === "user" || l.role === "bot")) : []; } catch { return []; }
}

export function ChatWindow({ onClose }: { onClose: () => void }) {
  const [lines, setLines] = useState<Line[]>(saved), [text, setText] = useState(""), [busy, setBusy] = useState(false);
  const box = useRef<HTMLDialogElement>(null), field = useRef<HTMLInputElement>(null), log = useRef<HTMLDivElement>(null), request = useRef<AbortController>(null);

  useEffect(() => {
    const d = box.current!;
    // On a phone the chat covers the page, so the page behind is switched off. On a large screen both stay usable.
    if (isWide()) { d.show(); field.current?.focus(); } else { d.showModal(); d.focus(); }
    return () => { request.current?.abort(); d.close(); };
  }, []);
  useEffect(() => {
    try { sessionStorage.setItem(SAVED, JSON.stringify(lines.slice(-40))); } catch { /* Private mode: the chat just is not kept. */ }
    // Show a new answer from its first line, or the end while waiting.
    const el = log.current, answer = [...(el?.querySelectorAll<HTMLElement>("[data-line]") ?? [])].at(-1);
    if (el && answer) el.scrollTo({ top: !busy ? answer.offsetTop - 70 : el.scrollHeight, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }, [lines, busy]);

  async function send(question: string) {
    const q = question.trim().slice(0, 500);
    if (!q || busy) return;
    const asked: Line[] = [...lines, { role: "user", text: q }];
    setLines(asked); setText(""); setBusy(true);
    const stop = (request.current = new AbortController()), pause = new Promise((r) => setTimeout(r, 700));
    let reply: ChatReply;
    try {
      const r = await fetch("/api/chat", { method: "POST", headers: { "content-type": "application/json" }, signal: AbortSignal.any([stop.signal, AbortSignal.timeout(20_000)]), body: JSON.stringify({ messages: asked.slice(-20).map(({ role, text }) => ({ role, text })) }) });
      if (!r.ok) throw new Error(String(r.status));
      reply = (await r.json()) as ChatReply;
    } catch { reply = TROUBLE; }
    await pause;
    if (stop.signal.aborted) return;
    setLines([...asked, { role: "bot", text: reply.text, reply }]); setBusy(false);
    if (isWide()) field.current?.focus();
  }
  const follow = () => { if (!isWide()) onClose(); };
  const chips = lines.at(-1)?.reply?.chips;

  return (
    <dialog ref={box} tabIndex={-1} aria-labelledby="tuki-name" onCancel={(e) => { e.preventDefault(); onClose(); }} onKeyDown={(e) => { if (e.key === "Escape") { e.preventDefault(); onClose(); } }}
      className="chat-window fixed inset-0 z-40 m-0 hidden h-dvh max-h-none w-full max-w-none flex-col overflow-hidden bg-void text-frost outline-none open:flex md:inset-auto md:right-5 md:bottom-5 md:h-[min(43rem,calc(100dvh-6.5rem))] md:w-[26rem] md:rounded-[1.25rem_4rem_1.25rem_1.25rem] md:border md:border-line md:shadow-[0_40px_90px_-30px_rgb(12_16_51/0.75)]">
      <header className="night relative shrink-0 bg-[linear-gradient(90deg,rgb(12_16_51/0.55),rgb(12_16_51/0.8)),url(/world/night-1-phone.webp)] bg-cover bg-[50%_40%] pt-4 pb-9">
        <div className="flex items-center gap-3 px-4">
          <Tuki thinking={busy} className="size-[4.5rem] shrink-0" />
          <div className="min-w-0 flex-1"><h2 id="tuki-name" className="display text-3xl">Tuki</h2><p className="text-sm text-haze">{busy ? "Looking through our tours" : "Trip Quickly travel bot"}</p></div>
          {lines.length > 0 && <button type="button" onClick={() => { request.current?.abort(); setBusy(false); setLines([]); }} className="min-h-10 rounded-full px-3 text-sm font-semibold hover:bg-white/15">Clear</button>}
          <button type="button" onClick={onClose} aria-label="Close chat" className="grid size-11 place-items-center rounded-full bg-white/15 text-lg hover:bg-white/25 md:mr-3"><Close /></button>
        </div>
      </header>
      <svg aria-hidden="true" viewBox="0 0 1440 90" preserveAspectRatio="none" className="pointer-events-none relative -mt-6 h-6 w-full shrink-0 text-void"><path fill="currentColor" d="M0 91V48c120-44 240-44 360-6s240 38 360 0 240-38 360 0 240 38 360 0v49z" /></svg>

      <div ref={log} role="log" aria-label="Chat with Tuki" tabIndex={0} className="relative flex-1 space-y-4 overflow-y-auto overscroll-contain px-4 pt-2 pb-4 outline-offset-[-3px]">
        {lines.length === 0 && (
          <div>
            <p className="display text-3xl leading-tight">Where shall we go?</p>
            <p className="mt-1.5 text-haze">Pick a mood, or type a place or a budget.</p>
            <ul className="mt-4 grid grid-cols-2 gap-2.5">
              {START.map(([label, photo]) => (
                <li key={label}><button type="button" onClick={() => send(label)} className="night group relative isolate flex h-28 w-full items-end overflow-hidden rounded-[0.6rem_1.75rem_0.6rem_0.6rem] p-3 text-left">
                  <Image src={`/media/photos/${photo}`} alt="" fill sizes="13rem" className="-z-10 object-cover transition-[scale] duration-500 group-hover:scale-110" />
                  <span aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-t from-[#0c1033]/90 to-[#0c1033]/10" /><span className="display text-xl">{label}</span>
                </button></li>
              ))}
            </ul>
            <Chips items={ASK} onPick={send} />
          </div>
        )}
        {lines.map((l, i) => l.role === "user"
          ? <p key={i} data-line className="chat-in ml-auto w-fit max-w-[85%] rounded-[1.25rem_1.25rem_0.3rem_1.25rem] bg-coral px-4 py-2.5 font-medium break-words text-ink"><span className="sr-only">You: </span>{l.text}</p>
          : <div key={i} data-line className="chat-in space-y-3">
              <p className="w-fit max-w-[92%] rounded-[0.3rem_1.25rem_1.25rem_1.25rem] border border-line bg-abyss px-4 py-3 leading-relaxed break-words"><span className="sr-only">Tuki: </span>{l.text}</p>
              {!!l.reply?.tours?.length && <Tours tours={l.reply.tours} onFollow={follow} />}
              {!!l.reply?.links?.length && <div className="flex flex-wrap gap-2">{l.reply.links.map((a) => <Action key={a.href + a.label} {...a} onFollow={follow} />)}</div>}
            </div>)}
        {busy && <p data-line className="flex w-fit gap-1.5 rounded-[0.3rem_1.25rem_1.25rem_1.25rem] border border-line bg-abyss px-4 py-4"><span className="sr-only">Tuki is thinking</span>{[0, 1, 2].map((n) => <span key={n} aria-hidden="true" className="chat-dot size-2 rounded-full bg-ion" style={{ animationDelay: `${n * 160}ms` }} />)}</p>}
        {!busy && !!chips?.length && <Chips items={chips} onPick={send} />}
      </div>

      <form onSubmit={(e) => { e.preventDefault(); void send(text); }} className="shrink-0 border-t border-line px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <div className="flex gap-2">
          <input ref={field} value={text} onChange={(e) => setText(e.target.value)} maxLength={500} aria-label="Your question" placeholder="Try “Kerala, 10 days”" autoComplete="off" enterKeyHint="send" className="field min-w-0 rounded-full! text-base!" />
          <button aria-label="Send" disabled={busy || !text.trim()} className="btn-main grid size-12 shrink-0 place-items-center rounded-full text-xl disabled:opacity-50"><Plane className="-rotate-45" /></button>
        </div>
        <p className="mt-2 text-center text-xs text-haze">Tuki is a bot. Check the tour page before you book.</p>
      </form>
    </dialog>
  );
}

const Chips = ({ items, onPick }: { items: string[]; onPick: (s: string) => void }) => (
  <ul aria-label="Quick replies" className="mt-4 flex flex-wrap gap-2">
    {items.map((c, i) => <li key={c}><button type="button" onClick={() => onPick(c)} style={tint(TINTS[i % TINTS.length]!)} className="min-h-10 rounded-full bg-(--tint) px-4 text-[0.95rem] font-semibold text-ink transition-transform hover:-translate-y-0.5">{c}</button></li>)}
  </ul>
);
const Tours = ({ tours, onFollow }: { tours: ChatTour[]; onFollow: () => void }) => (
  <ul aria-label="Tours" className="no-bar -mx-4 flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 pb-1">
    {tours.map((t) => (
      <li key={t.slug} className={`snap-start ${tours.length === 1 ? "w-full" : "w-[13.5rem] shrink-0"}`}>
        <Link href={`/tours/${t.slug}`} prefetch={false} onClick={onFollow} style={tint(t.tint)} className="bento group block h-full overflow-hidden rounded-[0.6rem_2rem_0.6rem_0.6rem]">
          <span className="relative block h-28 overflow-hidden bg-(--tint)">{t.image && <Image src={t.image} alt="" fill sizes="24rem" className="object-cover transition-[scale] duration-500 group-hover:scale-105" />}<span className="absolute bottom-2 left-2 rounded-full bg-(--tint) px-2.5 py-0.5 text-xs font-semibold text-ink">{t.kind}</span></span>
          <span className="block p-3"><strong className="display block text-xl leading-tight">{t.title}</strong><span className="mt-0.5 block text-sm text-haze">{t.length}</span><span className="mt-1.5 block text-lg font-semibold tabular-nums">{t.price}</span><span className="block text-xs text-haze">{t.basis}</span></span>
        </Link>
      </li>
    ))}
  </ul>
);
function Action({ label, href, as, onFollow }: ChatLink & { onFollow: () => void }) {
  const look = `btn min-h-10 px-4 text-sm ${as === "whatsapp" ? "btn-main" : "btn-line"}`;
  if (as === "page") return <Link href={href} prefetch={false} onClick={onFollow} className={look}>{label}<ArrowUpRight /></Link>;
  return <a href={href} className={look}>{as === "call" ? <Phone /> : <Chat />}{label}</a>;
}
