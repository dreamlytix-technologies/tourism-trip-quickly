"use client";
import { useEffect, useRef, useState } from "react";
import { AccountLinks } from "./account-links";
import { User } from "./icons";

/** The header's Login button, a user icon. It opens a short list; a click elsewhere, Escape or tabbing away closes it. */
export function LoginMenu() {
  const [open, setOpen] = useState(false), box = useRef<HTMLDivElement>(null), button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [open]);
  return (
    <div ref={box} className="relative hidden sm:block"
      onKeyDown={(e) => { if (e.key === "Escape" && open) { setOpen(false); button.current?.focus(); } }}
      onBlur={(e) => { if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setOpen(false); }}>
      <button ref={button} type="button" aria-label="Login" title="Login" aria-expanded={open} aria-controls={open ? "login-options" : undefined} onClick={() => setOpen(!open)}
        className="grid size-10 shrink-0 place-items-center rounded-full border border-line bg-abyss/60 backdrop-blur-md transition-all hover:border-edge hover:bg-frost/8 hover:text-ion aria-expanded:border-edge aria-expanded:text-ion">
        <User />
      </button>
      {open && (
        <div id="login-options" className="dropdown-list absolute top-full right-0 z-50 mt-2.5 w-64 rounded-2xl border border-line bg-abyss p-2 shadow-[0_24px_50px_-18px_rgb(20_10_60/0.5)]">
          <AccountLinks onPick={() => { setOpen(false); button.current?.focus(); }} />
        </div>
      )}
    </div>
  );
}
