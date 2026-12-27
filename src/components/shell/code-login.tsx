"use client";
import { useEffect, useState } from "react";
import { AdminForm, Field } from "@/components/admin/form";
import type { CodeResult } from "@/lib/code-login";
import { CodeBoxes } from "./code-boxes";
import { PopupBody } from "./popup";

type Action = (state: CodeResult, form: FormData) => Promise<CodeResult>;
/** Logging in with a mobile number: the number, then the code sent to it, then a name if the person is new. */
export function CodeLogin({ id, title, lead, next, send, check, saveName, children }: { id: string; title: string; lead: string; next?: string; send: Action; check: Action; saveName?: Action; children?: React.ReactNode }) {
  const [sent, setSent] = useState<NonNullable<CodeResult["sent"]> | null>(null), [round, setRound] = useState(0), [named, setNamed] = useState(true), [wait, setWait] = useState(0);
  useEffect(() => { if (!wait) return; const t = setTimeout(() => setWait(wait - 1), 1000); return () => clearTimeout(t); }, [wait]);
  const ask: Action = async (state, form) => { const r = await send(state, form); if (r.sent) { setSent(r.sent); setRound((n) => n + 1); setWait(30); } return r; };
  const hidden = <>{sent && <input type="hidden" name="phone" value={sent.phone} />}{next && <input type="hidden" name="next" value={next} />}</>;

  if (!named && saveName) return (
    <PopupBody key="name" id={id} title="Welcome to Trip Quickly" lead="What should we call you?">
      <AdminForm action={saveName} submit="Continue" busy="Saving" plain>{hidden}<Field name="name" label="Your name" autoComplete="name" maxLength={80} /></AdminForm>
    </PopupBody>
  );
  if (!sent) return (
    <PopupBody key="phone" id={id} title={title} lead={lead}>
      <AdminForm action={ask} submit="Send code" busy="Sending" plain><Field name="phone" label="Mobile number" type="tel" inputMode="tel" autoComplete="tel" placeholder="98765 43210" maxLength={20} /></AdminForm>
      {children}
    </PopupBody>
  );
  return (
    <PopupBody key={`code ${round}`} id={id} title="Enter the code" lead={`${sent.test ? "For" : "We sent a 6-digit code to"} +${sent.phone.slice(0, 2)} ${sent.phone.slice(2)}. It works for 5 minutes.`}>
      {sent.test && <p role="status" className="mb-4 rounded-xl border border-ion/45 bg-ion/12 p-3 text-sm"><strong className="font-semibold">Test mode, no SMS sent.</strong> {sent.test}</p>}
      <AdminForm action={async (state, form) => { const r = await check(state, form); if (r.needsName) setNamed(false); return r; }} submit="Log in" busy="Checking" plain>
        {hidden}<CodeBoxes name="code" label="6-digit code" />
      </AdminForm>
      <div className="mt-6 flex flex-wrap items-start gap-x-5 gap-y-2 border-t border-line pt-5 text-sm">
        <AdminForm action={ask} plain className="grid gap-3">{hidden}<button disabled={wait > 0} className="link cursor-pointer font-semibold disabled:cursor-default disabled:opacity-80">{wait > 0 ? `Send again in ${wait} s` : "Send the code again"}</button></AdminForm>
        <button type="button" onClick={() => setSent(null)} className="link cursor-pointer font-semibold">Change number</button>
      </div>
    </PopupBody>
  );
}
