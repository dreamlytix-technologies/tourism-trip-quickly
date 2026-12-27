"use client";
import { ownPassword } from "@/app/admin/actions";
import { PASSWORD_MIN } from "@/lib/admin/types";
import { Info } from "../shell/icons";
import { Popup } from "../shell/popup";
import { AdminForm, Password } from "./form";

const EVENT = "my-details";
export const DetailsButton = () => (
  <button type="button" aria-label="Your details" title="Your details" aria-haspopup="dialog" onClick={() => dispatchEvent(new CustomEvent(EVENT))}
    className="grid size-10 shrink-0 place-items-center rounded-full border border-line text-lg transition-colors hover:border-edge hover:bg-ion/12 hover:text-ion"><Info /></button>
);
/** Who is signed in, in a popup. The password can be changed here; an admin changes the rest under Staff. On phones it also holds Sign out, which the side menu has on wide screens. */
export function MyDetails({ name, role, rows, note, children }: { name: string; role: string; rows: [label: string, value: string][]; note: string; children?: React.ReactNode }) {
  return (
    <Popup event={EVENT} labelId="my-details">
      {() => (
        <>
          <div className="mt-7 flex items-center gap-4">
            <span aria-hidden="true" className="display grid size-14 shrink-0 place-items-center rounded-full bg-marigold text-2xl text-ink">{name.trim()[0]?.toUpperCase()}</span>
            <div className="min-w-0"><h2 id="my-details" className="display text-2xl break-words">{name}</h2><p className="text-haze">{role}</p></div>
          </div>
          <dl className="mt-5 divide-y divide-line border-y border-line">
            {rows.map(([k, v]) => <div key={k} className="flex flex-wrap justify-between gap-x-5 py-3"><dt className="text-haze">{k}</dt><dd className="min-w-0 font-semibold break-words tabular-nums">{v}</dd></div>)}
          </dl>
          <p className="mt-4 text-sm text-haze">{note}</p>
          <details className="mt-4"><summary className="link w-fit cursor-pointer text-sm font-semibold">Change your password</summary>
            <AdminForm action={ownPassword} submit="Change password" clear plain className="mt-4 grid gap-4">
              <Password name="current" label="Current password" autoComplete="current-password" /><Password name="password" label="New password" hint={`${PASSWORD_MIN} characters or more`} autoComplete="new-password" /><Password name="again" label="New password again" autoComplete="new-password" />
            </AdminForm>
          </details>
          {children}
        </>
      )}
    </Popup>
  );
}
