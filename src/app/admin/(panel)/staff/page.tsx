import { and, asc, eq, inArray, isNotNull } from "drizzle-orm";
import type { Metadata } from "next";
import { AdminForm, Field } from "@/components/admin/form";
import { Badge, DataTable, Title } from "@/components/admin/parts";
import { FormPopup, PopupButton, RowPopup } from "@/components/admin/form-popup";
import { db } from "@/db/client";
import { account, branch, user } from "@/db/schema";
import { pageFor } from "@/lib/admin/access";
import { Pin } from "@/components/shell/icons";
import { PASSWORD_MIN } from "@/lib/admin/types";
import { realEmail } from "@/lib/otp";
import { showPhone } from "@/lib/site";
import { staffAdd, staffChange } from "../../actions";

export const metadata: Metadata = { title: "Office Staff" };
const ROLES: [string, string][] = [["staff", "Office Staff"], ["admin", "Admin"]];
/** Everyone needs an email, a number and a branch. Older accounts may lack one. */
const Missing = ({ children }: { children: string }) => <span className="font-medium text-bad">{children}</span>;
const COLUMNS = ["Name", "Email & phone", "Branch", "Role", "Login"] as const;
export default async function Staff() {
  const me = await pageFor("admin"), offices = await db().select({ slug: branch.slug, name: branch.name }).from(branch).orderBy(asc(branch.sort));
  const places: [string, string][] = [["", "Choose a branch"], ...offices.map((b) => [b.slug, b.name] as [string, string])], at = (slug: string | null) => offices.find((b) => b.slug === slug)?.name;
  const people = await db().select({ id: user.id, branch: user.branch, name: user.name, email: user.email, hasPassword: account.id, phone: user.phoneNumber, role: user.role, banned: user.banned }).from(user)
    .leftJoin(account, and(eq(account.userId, user.id), eq(account.providerId, "credential"), isNotNull(account.password))).where(inArray(user.role, ["staff", "admin"])).orderBy(asc(user.name));
  return (
    <>
      <Title action={<PopupButton id="person" className="btn btn-main">Add a person</PopupButton>} note="Office staff see enquiries, bookings, trips and winners. Admins see and change everything.">Office Staff</Title>
      <DataTable label="Office Staff table" columns={COLUMNS} last="Actions" rows={people.map((p) => {
          const email = realEmail(p.email), place = at(p.branch), role = p.role === "admin" ? "Admin" : "Office Staff";
          return {
            id: p.id, color: "violet",
            cells: {
              Name: <><strong className="font-semibold break-words">{p.name}</strong>{p.id === me.id && " (you)"}</>,
              "Email & phone": <><span className="block [overflow-wrap:anywhere]">{email ?? <Missing>Add an email</Missing>}</span>{p.phone ? <a href={`tel:+${p.phone}`} className="link block w-fit whitespace-nowrap">{showPhone(p.phone)}</a> : <Missing>Add a mobile number</Missing>}</>,
              Branch: place ? <span className="inline-flex items-center gap-1.5 rounded-full bg-marigold px-3 py-1 font-semibold text-ink"><Pin className="shrink-0" />{place}</span> : <Missing>Choose a branch</Missing>,
              Role: <Badge tone={p.role === "admin" ? "wait" : "good"}>{role}</Badge>,
              Login: p.banned ? <Badge tone="off">Switched off</Badge> : email && p.hasPassword ? "Working" : <Missing>Cannot log in yet. Set an email and password.</Missing>,
            },
            form: (
              <div className="flex flex-wrap items-start gap-2">
                <RowPopup id={p.id} text="Update" about={p.name} title={p.name} note={p.id === me.id ? "Another admin can change your role and login. Change your password under Your details." : [role, place].filter(Boolean).join(", ")}>
                  <div className="grid gap-5">
                    {p.id !== me.id && <AdminForm action={staffChange.bind(null, p.id)} submit="Update role" plain><input type="hidden" name="what" value="role" /><Field name="role" label="Role" defaultValue={p.role} choices={ROLES} /></AdminForm>}
                    <AdminForm action={staffChange.bind(null, p.id)} submit="Update branch" plain><input type="hidden" name="what" value="branch" /><Field name="branch" label="Branch" defaultValue={at(p.branch) ? p.branch! : ""} choices={places} /></AdminForm>
                    {p.id !== me.id && <AdminForm action={staffChange.bind(null, p.id)} submit="Update login" plain clear className="grid gap-3"><input type="hidden" name="what" value="login" /><Field name="email" label="Email" type="email" autoComplete="off" defaultValue={realEmail(p.email) ?? ""} /><Field name="password" label="New password" hint={p.hasPassword ? "leave empty to keep the old one" : `${PASSWORD_MIN} characters or more`} autoComplete="off" /></AdminForm>}
                    <AdminForm action={staffChange.bind(null, p.id)} submit="Update number" plain clear><input type="hidden" name="what" value="phone" /><Field name="phone" label={p.phone ? "New mobile number" : "Mobile number"} type="tel" autoComplete="off" /></AdminForm>
                    {p.id !== me.id && <AdminForm action={staffChange.bind(null, p.id)} plain confirm={p.banned ? undefined : `Switch off ${p.name}'s account? They are signed out at once.`}><button name="what" value={p.banned ? "on" : "off"} className="btn btn-line justify-self-start">{p.banned ? "Switch account on" : "Switch account off"}</button></AdminForm>}
                  </div>
                </RowPopup>
                {p.id !== me.id && (
                  <AdminForm action={staffChange.bind(null, p.id)} plain className="grid gap-2 max-md:flex-1" confirm={`Delete ${p.name}'s account? This cannot be undone. They are signed out at once, and trips they are in charge of will have nobody. To only stop them logging in, use Switch account off under Update.`}>
                    <button name="what" value="delete" className="min-h-10 rounded-xl border border-bad/30 px-4 text-sm font-semibold text-bad transition-colors hover:border-bad hover:bg-bad/8 max-md:w-full">Delete<span className="sr-only"> {p.name}</span></button>
                  </AdminForm>
                )}
              </div>
            ),
          };
        })} />
      <FormPopup id="person" title="Add a person" wide>
        <AdminForm action={staffAdd} submit="Add person" clear className="grid gap-4 sm:grid-cols-2 [&>*:nth-last-child(-n+2)]:sm:col-span-2">
          <Field name="name" label="Name" autoComplete="off" /><Field name="phone" label="Mobile number" type="tel" autoComplete="off" /><Field name="email" label="Email" hint="they log in with it" type="email" autoComplete="off" /><Field name="password" label="First password" hint={`${PASSWORD_MIN} characters or more`} autoComplete="off" /><Field name="role" label="Role" choices={ROLES} /><Field name="branch" label="Branch" choices={places} />
        </AdminForm>
      </FormPopup>
    </>
  );
}
