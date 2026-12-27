"use client";
import { useActionState, useEffect, useRef, useState } from "react";
import { submitEnquiry, type EnquiryState } from "./actions";

function Field({ name, label, state, hint, children }: { name: string; label: string; state: EnquiryState; hint?: string; children: (p: { id: string; name: string; defaultValue?: string; "aria-invalid"?: boolean; "aria-describedby"?: string; className: string }) => React.ReactNode }) {
  const error = state.errors?.[name]?.[0], id = `enquiry-${name}`;
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold">{label}{hint && <span className="font-normal text-haze"> ({hint})</span>}</label>
      {children({ id, name, defaultValue: state.values?.[name], "aria-invalid": error ? true : undefined, "aria-describedby": error ? `${id}-error` : undefined, className: "field" })}
      {error && <p id={`${id}-error`} className="mt-1.5 text-sm font-medium text-bad">{error}</p>}
    </div>
  );
}

export function EnquiryForm({ subject, source, branches, whatsappHref }: { subject?: string; source: string; branches: string[]; whatsappHref: string }) {
  const [state, action, pending] = useActionState(submitEnquiry, { status: "idle" });
  const [submissionId, setId] = useState("");
  const status = useRef<HTMLDivElement>(null);
  useEffect(() => setId(crypto.randomUUID()), []);
  useEffect(() => { if (state.status !== "idle") status.current?.focus(); }, [state]);

  if (state.status === "sent") return (
    <div ref={status} tabIndex={-1} role="status" className="rounded-2xl border border-ion/45 bg-ion/12 p-6">
      <p className="display text-2xl">Enquiry sent</p>
      <p className="mt-2 text-frost/90">We will call you on the number you gave. For a faster answer, <a className="link font-semibold" href={whatsappHref}>message us on WhatsApp</a>.</p>
    </div>
  );
  return (
    <form action={action} noValidate className="grid gap-4">
      {state.message && <div ref={status} tabIndex={-1} role="alert" className="rounded-xl border border-bad bg-bad/10 p-4 text-sm font-medium text-bad">{state.message}</div>}
      <input type="hidden" name="submissionId" value={submissionId} /><input type="hidden" name="source" value={source} />
      {subject && <input type="hidden" name="subject" value={subject} />}
      <div className="absolute -left-[999rem]" aria-hidden="true"><label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
      <Field name="name" label="Your name" state={state}>{(p) => <input {...p} autoComplete="name" required maxLength={80} />}</Field>
      <Field name="phone" label="Phone number" state={state}>{(p) => <input {...p} type="tel" autoComplete="tel" required />}</Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field name="travellers" label="Travellers" hint="optional" state={state}>{(p) => <input {...p} type="number" inputMode="numeric" min={1} max={200} />}</Field>
        <Field name="branch" label="Nearest branch" state={state}>{(p) => <select key={p.defaultValue} {...p} required><option value="">Choose a branch</option>{branches.map((b) => <option key={b}>{b}</option>)}</select>}</Field>
      </div>
      <Field name="email" label="Email" hint="optional" state={state}>{(p) => <input {...p} type="email" autoComplete="email" />}</Field>
      <Field name="message" label="When do you want to travel?" hint="optional" state={state}>{(p) => <textarea {...p} rows={3} maxLength={2000} />}</Field>
      <button className="btn btn-main mt-1 w-full" disabled={pending}>{pending ? "Sending" : "Send enquiry"}</button>
    </form>
  );
}
