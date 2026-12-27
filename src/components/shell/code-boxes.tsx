"use client";
import { useId, useState } from "react";
import { useErrors } from "@/components/admin/form";

const LENGTH = 6;
/** The login code, one digit to a box. The boxes are only a picture: one real input lies over them, so pasting, the phone's own code filling and screen readers work as usual. */
export function CodeBoxes({ name, label }: { name: string; label: string }) {
  const errors = useErrors(), error = errors[name], id = useId(), [code, setCode] = useState(""), [seen, setSeen] = useState(errors);
  // A full code that was wrong is cleared, ready for the next try.
  if (seen !== errors) { setSeen(errors); if (error && code.length === LENGTH) setCode(""); }
  const at = Math.min(code.length, LENGTH - 1);
  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-sm font-semibold">{label}</label>
      <div className="group relative">
        <div aria-hidden="true" className="grid grid-cols-6 gap-1.5 sm:gap-2.5">
          {Array.from({ length: LENGTH }, (_, i) => (
            <span key={i} className={`display grid h-14 place-items-center rounded-xl border-2 text-2xl tabular-nums transition-[border-color,background-color,box-shadow] duration-150 sm:h-15 ${error ? "border-bad" : code[i] ? "border-ion" : "border-edge"} ${code[i] ? "bg-ion/12" : "bg-void/60"} ${i === at ? "group-focus-within:border-ion group-focus-within:shadow-[0_0_0_4px_color-mix(in_oklab,var(--color-ion)_22%,transparent)]" : ""}`}>
              {code[i] ?? (i === at && <span className="hidden h-6 w-0.5 rounded-full bg-ion group-focus-within:block motion-safe:animate-pulse" />)}
            </span>
          ))}
        </div>
        <input id={id} name={name} value={code} inputMode="numeric" autoComplete="one-time-code" aria-invalid={error ? true : undefined} aria-describedby={error ? `${id}-e` : undefined}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, LENGTH))}
          // Digits go in and out at the end only, because that is all the boxes can show.
          onSelect={(e) => { const box = e.currentTarget, end = box.value.length; if (box.selectionStart === box.selectionEnd && box.selectionStart !== end) box.setSelectionRange(end, end); }}
          className="absolute inset-0 size-full cursor-text text-base opacity-0" />
      </div>
      {error && <p id={`${id}-e`} className="mt-2 text-sm font-medium text-bad">{error}</p>}
    </div>
  );
}
