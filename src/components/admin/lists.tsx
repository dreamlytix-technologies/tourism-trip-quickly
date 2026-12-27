"use client";
import { useRef, useState } from "react";
import { FieldError } from "./form";

const small = "btn btn-line min-h-10 px-3.5 text-sm";
/** Tells the form it has changed, which adding or removing a row does not do by itself. */
const touch = (el: HTMLElement | null) => el?.closest("form")?.dispatchEvent(new Event("change", { bubbles: true }));
let last = 0;
const row = <T,>(value: T) => ({ key: ++last, value });

export function DayPlan({ days }: { days: string[] }) {
  const [rows, setRows] = useState(() => (days.length ? days : [""]).map((value, key) => ({ key: -key - 1, value }))), box = useRef<HTMLFieldSetElement>(null);
  const change = (next: typeof rows) => { setRows(next); touch(box.current); };
  return (
    <fieldset ref={box} className="grid gap-3">
      <legend className="mb-2 text-sm font-semibold">Day plan</legend>
      <FieldError name="itinerary" />
      {rows.map((r, i) => (
        <div key={r.key} className="grid grid-cols-[1fr_auto] items-start gap-2">
          <textarea name="itinerary" aria-label={`Day ${i + 1}`} placeholder={`Day ${i + 1}`} defaultValue={r.value} rows={3} className="field" />
          <div className="grid gap-1.5">
            <span aria-hidden="true" className="text-center text-xs font-semibold text-haze">Day {i + 1}</span>
            <button type="button" className={small} onClick={() => change(rows.filter((x) => x !== r))} aria-label={`Remove day ${i + 1}`}>Remove</button>
          </div>
        </div>
      ))}
      <button type="button" className={`${small} justify-self-start`} onClick={() => change([...rows, row("")])}>Add day {rows.length + 1}</button>
    </fieldset>
  );
}

export function GroupPrices({ prices }: { prices: { people: string; price: string }[] }) {
  const [rows, setRows] = useState(() => prices.map((value, key) => ({ key: -key - 1, value }))), box = useRef<HTMLFieldSetElement>(null);
  const change = (next: typeof rows) => { setRows(next); touch(box.current); };
  return (
    <fieldset ref={box} className="grid gap-2">
      <legend className="mb-2 text-sm font-semibold">Price by group size <span className="font-normal text-haze">(optional)</span></legend>
      {rows.map((r, i) => (
        <div key={r.key} className="grid grid-cols-[1fr_1.4fr_auto] gap-2">
          <input name="groupPeople" aria-label={`Group ${i + 1}: people`} placeholder="People" inputMode="numeric" defaultValue={r.value.people} className="field" />
          <input name="groupPaise" aria-label={`Group ${i + 1}: price each in rupees`} placeholder="₹ each" inputMode="decimal" defaultValue={r.value.price} className="field" />
          <button type="button" className={small} onClick={() => change(rows.filter((x) => x !== r))} aria-label={`Remove group ${i + 1}`}>Remove</button>
        </div>
      ))}
      <FieldError name="groupPrices" />
      <button type="button" className={`${small} justify-self-start`} onClick={() => change([...rows, row({ people: "", price: "" })])}>Add a group size</button>
    </fieldset>
  );
}

/** Phone cameras make photos far larger than the site needs. */
async function shrink(file: File): Promise<Blob> {
  const image = await createImageBitmap(file).catch(() => null);
  if (!image) return file; // Let the server say what is wrong with it.
  const scale = Math.min(1, 2400 / Math.max(image.width, image.height)), canvas = document.createElement("canvas");
  if (scale === 1 && file.size < 3_000_000) return file;
  canvas.width = Math.round(image.width * scale); canvas.height = Math.round(image.height * scale);
  canvas.getContext("2d")!.drawImage(image, 0, 0, canvas.width, canvas.height);
  return new Promise((done) => canvas.toBlob((b) => done(b ?? file), "image/jpeg", 0.86));
}

export function Photos({ name, label, hint, photos, many }: { name: string; label: string; hint?: string; photos: string[]; many?: boolean }) {
  const [list, setList] = useState(photos), [busy, setBusy] = useState(0), [problems, setProblems] = useState<string[]>([]), box = useRef<HTMLFieldSetElement>(null);
  const change = (next: (l: string[]) => string[]) => { setList(next); touch(box.current); };
  const add = async (files: File[]) => {
    setProblems([]); setBusy(files.length);
    for (const file of files) { // One at a time, so a slow connection is not flooded and the order is kept.
      try {
        const r = await fetch("/admin/upload", { method: "POST", body: await shrink(file) }), answer = (await r.json().catch(() => ({}))) as { path?: string; error?: string };
        if (answer.path) change((l) => (many ? [...l, answer.path!] : [answer.path!]));
        else setProblems((p) => [...p, `${file.name}: ${answer.error ?? "not uploaded. Try again."}`]);
      } catch { setProblems((p) => [...p, `${file.name}: not uploaded. Check your connection and try again.`]); }
      setBusy((n) => n - 1);
    }
  };
  return (
    <fieldset ref={box} className="min-w-0">
      <legend className="mb-2 text-sm font-semibold">{label}{hint && <span className="font-normal text-haze"> ({hint})</span>}</legend>
      <ul className="mb-3 flex flex-wrap gap-3 empty:hidden">
        {list.map((src, i) => (
          <li key={src} className="w-[calc(50%-0.375rem)] sm:w-40">
            <input type="hidden" name={name} value={src} />
            {/* A plain img: these are small previews, and a new upload should show at once. */}
            <img src={src} alt={`Photo ${i + 1}`} loading="lazy" className="aspect-[3/2] w-full rounded-xl border border-line object-cover" />
            <div className="mt-1.5 flex gap-1.5">
              {many && i > 0 && <button type="button" className={`${small} flex-1 px-1`} onClick={() => change((l) => l.map((x, n) => (n === i - 1 ? src : n === i ? l[i - 1]! : x)))} aria-label={`Move photo ${i + 1} earlier`}>Earlier</button>}
              <button type="button" className={`${small} flex-1 px-1`} onClick={() => change((l) => l.filter((x) => x !== src))} aria-label={`Remove photo ${i + 1}`}>Remove</button>
            </div>
          </li>
        ))}
      </ul>
      <label className={`${small} cursor-pointer focus-within:outline-2 focus-within:outline-ion ${busy ? "pointer-events-none opacity-60" : ""}`}>
        {busy ? `Uploading, ${busy} left` : many ? "Add photos" : list.length ? "Change photo" : "Add a photo"}
        <input type="file" accept="image/*" multiple={many} disabled={busy > 0} className="sr-only" onChange={(e) => { e.stopPropagation(); void add([...e.target.files!]); e.target.value = ""; }} />
      </label>
      <div role="alert" className="mt-2 text-sm font-medium text-bad empty:hidden">{problems.map((p) => <p key={p}>{p}</p>)}</div>
      <div className="mt-2 empty:hidden"><FieldError name={name} /></div>
    </fieldset>
  );
}
