"use client";
import Image from "next/image";
import { useEffect, useId, useRef, useState } from "react";
import { tint as tintStyle, type Tint } from "@/lib/tints";
import { Check, Next } from "./icons";

export type Choice = { value: string; label: string; /** A small picture or a colour dot before the words. */ photo?: string; tint?: Tint };
type Props = {
  label: string; name: string; choices: Choice[];
  /** With both of these the page keeps the value. Without them the list keeps it, for a plain form. */
  value?: string; onPick?: (value: string) => void;
};
/** A list to pick one thing from. Works like the browser's own: arrow keys, Home, End, typing a letter, Enter and Escape. */
export function Dropdown({ label, name, choices, value, onPick }: Props) {
  const id = useId(), list = useRef<HTMLUListElement>(null), button = useRef<HTMLButtonElement>(null), typed = useRef({ text: "", at: 0 });
  const [own, setOwn] = useState(""), [open, setOpen] = useState(false), [near, setNear] = useState(0);
  const picked = Math.max(0, choices.findIndex((c) => c.value === (onPick ? (value ?? "") : own))), now = choices[picked]!;
  useEffect(() => { if (open) list.current?.children[near]?.scrollIntoView({ block: "nearest" }); }, [open, near]);

  const show = () => { setNear(picked); setOpen(true); };
  const pick = (i: number) => { setOpen(false); if (i === picked) return; if (onPick) onPick(choices[i]!.value); else setOwn(choices[i]!.value); };
  const keys = (e: React.KeyboardEvent) => {
    const last = choices.length - 1, to = { ArrowDown: Math.min(last, near + 1), ArrowUp: Math.max(0, near - 1), Home: 0, End: last }[e.key];
    if (to !== undefined) { e.preventDefault(); if (open) setNear(to); else show(); }
    else if (e.key === "Enter" || (e.key === " " && !typed.current.text)) { e.preventDefault(); if (open) pick(near); else show(); }
    else if (e.key === "Escape" && open) { e.preventDefault(); setOpen(false); }
    else if (e.key === "Tab" && open) pick(near);
    else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault();
      const t = typed.current;
      t.text = (e.timeStamp - t.at < 700 ? t.text : "") + e.key.toLowerCase(); t.at = e.timeStamp;
      const hit = choices.findIndex((c) => c.label.toLowerCase().startsWith(t.text));
      if (!open) show();
      if (hit >= 0) setNear(hit);
      setTimeout(() => { if (typed.current.at === e.timeStamp) typed.current.text = ""; }, 700);
    }
  };
  const mark = (c: Choice) => c.photo ? <Image src={c.photo} alt="" width={80} height={80} sizes="2.5rem" className="size-9 shrink-0 rounded-lg object-cover" /> : c.tint ? <span aria-hidden="true" style={tintStyle(c.tint)} className="size-3 shrink-0 rounded-full bg-(--tint)" /> : null;
  return (
    <div className="relative min-w-0">
      <span id={`${id}-label`} onClick={() => button.current?.focus()} className="mb-1.5 block text-sm font-medium text-haze">{label}</span>
      {!onPick && <input type="hidden" name={name} value={own} />}
      <button ref={button} type="button" role="combobox" aria-haspopup="listbox" aria-expanded={open} aria-labelledby={`${id}-label`} aria-controls={open ? `${id}-list` : undefined} aria-activedescendant={open ? `${id}-${near}` : undefined}
        onClick={(e) => { e.currentTarget.focus(); if (open) setOpen(false); else show(); }} onKeyDown={keys} onBlur={() => setOpen(false)}
        className={`field flex w-full cursor-pointer items-center gap-2.5 text-left transition-colors ${open || picked ? "border-ion" : ""}`}>
        {now.tint && mark(now)}
        <span className={`min-w-0 flex-1 truncate ${picked ? "font-semibold" : ""}`}>{now.label}</span>
        <span aria-hidden="true" className={`grid size-6 shrink-0 place-items-center rounded-full transition-[rotate,background-color] duration-200 ${open ? "-rotate-180 bg-ion text-void" : "bg-ion/12 text-ion"}`}><Next className="size-4 rotate-90" /></span>
      </button>
      {open && (
        <ul ref={list} id={`${id}-list`} role="listbox" aria-labelledby={`${id}-label`} onMouseDown={(e) => e.preventDefault()}
          className="dropdown-list absolute top-full left-0 z-30 mt-2 max-h-[21.25rem] w-max max-w-[min(22rem,calc(100vw-4.5rem))] min-w-full overflow-y-auto overscroll-contain rounded-2xl border border-line bg-abyss p-1.5 shadow-[0_24px_50px_-18px_rgb(20_10_60/0.5)]">
          {choices.map((c, i) => (
            <li key={c.value} id={`${id}-${i}`} role="option" aria-selected={i === picked} onClick={() => pick(i)} onPointerMove={() => { if (near !== i) setNear(i); }}
              className={`flex min-h-11 cursor-pointer items-center gap-3 rounded-xl px-3 py-1 ${c.photo ? "pl-1.5" : ""} ${i === near ? "bg-ion/12" : ""} ${i === picked ? "font-semibold text-ion" : "text-frost"}`}>
              {mark(c)}<span className="flex-1">{c.label}</span>{i === picked && <Check className="size-5 shrink-0" />}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
