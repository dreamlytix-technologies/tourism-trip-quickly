"use client";
import { createContext, startTransition, useActionState, useContext, useEffect, useId, useRef, useState } from "react";
import type { Result } from "@/lib/admin/types";

const Errors = createContext<Record<string, string>>({});
/** The form's messages by box name, for a box drawn in its own way. */
export const useErrors = () => useContext(Errors);
type Action = (state: Result, form: FormData) => Promise<Result>;

/** Sends the form without clearing it, so nothing typed is lost when something needs fixing. Warns before leaving with unsaved changes. */
export function AdminForm({ action, submit, busy = "Saving", children, className = "grid gap-4", clear, plain, confirm: ask }: {
  action: Action; submit?: string; busy?: string; children?: React.ReactNode; className?: string; /** Empty the form after it is saved. */ clear?: boolean; plain?: boolean; confirm?: string;
}) {
  const [state, send, pending] = useActionState(action, {}), [dirty, setDirty] = useState(false);
  const form = useRef<HTMLFormElement>(null), note = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (state.ok) { setDirty(false); if (clear) form.current?.reset(); }
    if (state.error) (form.current?.querySelector<HTMLElement>('[aria-invalid="true"]') ?? note.current)?.focus();
  }, [state, clear]);
  useEffect(() => {
    if (!dirty || plain) return;
    const stay = (e: BeforeUnloadEvent) => e.preventDefault();
    addEventListener("beforeunload", stay);
    return () => removeEventListener("beforeunload", stay);
  }, [dirty, plain]);
  return (
    <form ref={form} method="post" noValidate className={className} aria-busy={pending} onChange={() => setDirty(true)}
      onSubmit={(e) => {
        e.preventDefault();
        if (pending || (ask && !confirm(ask))) return;
        const data = new FormData(e.currentTarget, (e.nativeEvent as SubmitEvent).submitter);
        startTransition(() => send(data));
      }}>
      <Errors value={state.errors ?? {}}>{children}</Errors>
      {submit && <div className="flex flex-wrap items-center gap-3"><button className="btn btn-main" disabled={pending}>{pending ? busy : submit}</button>{dirty && !pending && !plain && <span className="text-sm text-haze">Not saved yet</span>}</div>}
      <div role={state.error ? "alert" : "status"} className="empty:hidden">
        {state.error ? <p ref={note} tabIndex={-1} className="rounded-xl border border-bad bg-bad/10 p-3 text-sm font-medium text-bad">{state.error}</p>
          : state.ok && !dirty && !pending ? <p className="rounded-xl border border-ion/45 bg-ion/12 p-3 text-sm font-medium">{state.ok}</p> : null}
      </div>
    </form>
  );
}

type FieldProps = { name: string; label: string; hint?: string; optional?: boolean; className?: string; defaultValue?: string; rows?: number; choices?: [string, string][]; list?: string[] }
  & Pick<React.InputHTMLAttributes<HTMLInputElement>, "type" | "inputMode" | "min" | "max" | "autoComplete" | "maxLength" | "placeholder">;
/** A labelled box with its own error message. */
export function Field({ name, label, hint, optional, className, defaultValue, rows, choices, list, ...rest }: FieldProps) {
  const error = useContext(Errors)[name], id = useId();
  const p = { id, name, defaultValue, className: "field", "aria-invalid": error ? true : undefined, "aria-describedby": error ? `${id}-e` : undefined } as const;
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold">{label}{(hint || optional) && <span className="font-normal text-haze"> ({[optional && "optional", hint].filter(Boolean).join(", ")})</span>}</label>
      {choices ? <select {...p}>{choices.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>
        : rows ? <textarea {...p} rows={rows} maxLength={rest.maxLength} /> : <input {...p} {...rest} list={list && `${id}-l`} />}
      {list && <datalist id={`${id}-l`}>{list.map((v) => <option key={v} value={v} />)}</datalist>}
      {error && <p id={`${id}-e`} className="mt-1.5 text-sm font-medium text-bad">{error}</p>}
    </div>
  );
}
/** A password box with a button to check what was typed. */
export function Password({ name, label, hint, autoComplete }: Pick<FieldProps, "name" | "label" | "hint"> & { autoComplete: "current-password" | "new-password" }) {
  const [seen, setSeen] = useState(false);
  return (
    <div className="relative">
      <Field name={name} label={label} hint={hint} type={seen ? "text" : "password"} autoComplete={autoComplete} maxLength={128} />
      <button type="button" aria-pressed={seen} aria-label={`Show ${label.toLowerCase()}`} onClick={() => setSeen(!seen)} className="link absolute top-0 right-0 cursor-pointer px-1 text-sm font-semibold">{seen ? "Hide" : "Show"}</button>
    </div>
  );
}
export function FieldError({ name }: { name: string }) {
  const error = useContext(Errors)[name];
  return error ? <p role="alert" className="text-sm font-medium text-bad">{error}</p> : null;
}
export const Tick = ({ name, value, label, on }: { name: string; value?: string; label: string; on?: boolean }) => (
  <label className="flex min-h-10 cursor-pointer items-center gap-2.5 rounded-xl border border-line px-3 py-1.5 text-sm has-checked:border-ion has-checked:bg-ion/12">
    <input type="checkbox" name={name} value={value} defaultChecked={on} className="size-4.5 shrink-0 accent-(--color-ion)" />{label}
  </label>
);
