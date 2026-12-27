"use client";
import dynamic from "next/dynamic";
import { useCallback, useRef, useState } from "react";
import { Tuki } from "./tuki";

const load = () => import("./chat-window");
const ChatWindow = dynamic(() => load().then((m) => m.ChatWindow));

/** Tuki, in the corner on large screens and in the middle of the contact bar on phones. The window loads when it is first opened. */
export function ChatButton() {
  const [open, setOpen] = useState(false), button = useRef<HTMLButtonElement>(null);
  const close = useCallback(() => { setOpen(false); requestAnimationFrame(() => button.current?.focus()); }, []);
  return (
    <>
      <button ref={button} type="button" aria-haspopup="dialog" aria-expanded={open} onPointerEnter={load} onFocus={load} onClick={() => setOpen(true)}
        className={`tuki-button group fixed bottom-3 left-1/2 z-40 grid size-[4.25rem] -translate-x-1/2 place-items-center rounded-full md:right-5 md:bottom-5 md:left-auto md:size-20 md:translate-x-0 ${open ? "invisible" : ""}`}>
        <span className="pointer-events-none absolute right-full mr-1 rounded-full bg-ink px-3.5 py-1.5 text-sm font-semibold whitespace-nowrap text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 max-md:sr-only">Ask Tuki, the travel bot</span>
        <Tuki className="size-full drop-shadow-[0_10px_14px_rgb(12_16_51/0.45)]" />
      </button>
      {open && <ChatWindow onClose={close} />}
    </>
  );
}
