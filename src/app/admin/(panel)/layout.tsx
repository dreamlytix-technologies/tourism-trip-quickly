import { eq, isNull } from "drizzle-orm";
import Link from "next/link";
import { DetailsButton, MyDetails } from "@/components/admin/my-details";
import { AdminMain, AdminNav } from "@/components/admin/nav";
import { MyBranch } from "@/components/admin/parts";
import { Logo } from "@/components/shell/logo";
import { db } from "@/db/client";
import { booking, branch, enquiry, user, winner } from "@/db/schema";
import { pageFor } from "@/lib/admin/access";
import { CONTENT } from "@/lib/admin/content";
import { isAdmin } from "@/lib/admin/types";
import { longDate, todayInIndia } from "@/lib/dates";
import { realEmail } from "@/lib/otp";
import { showPhone } from "@/lib/site";
import { signOut } from "../actions";

export default async function Panel({ children }: { children: React.ReactNode }) {
  const who = await pageFor(), [[at], fresh, asked, waiting] = await Promise.all([
    db().select({ name: branch.name, kind: branch.kind }).from(user).innerJoin(branch, eq(branch.slug, user.branch)).where(eq(user.id, who.id)),
    db().$count(enquiry, eq(enquiry.status, "new")), db().$count(booking, eq(booking.status, "requested")), db().$count(winner, isNull(winner.givenAt))]);
  const showBranch = !!at || !isAdmin(who); // An admin made with the command has none until it is set under Office Staff.
  const groups = [
    [{ href: "/admin", name: "Enquiries", count: fresh }, { href: "/admin/bookings", name: "Bookings", count: asked }, { href: "/admin/tours", name: "Tours" }, { href: "/admin/winners", name: "Winners", count: waiting }],
    ...(isAdmin(who) ? [
      Object.entries(CONTENT).map(([k, c]) => ({ href: `/admin/${k}`, name: c.many })),
      [{ href: "/admin/staff", name: "Office Staff" }, { href: "/admin/log", name: "Change log" }],
    ] : []),
  ];
  const email = realEmail(who.email), rows: [string, string][] = [
    ...(showBranch ? [["Branch", at?.name ?? "None yet"] as [string, string]] : []), ["Email", email ?? "None yet"], ["Mobile number", who.phone ? showPhone(who.phone) : "None yet"],
    ...(who.addedAt ? [["Added on", longDate(todayInIndia(new Date(who.addedAt)))] as [string, string]] : []),
    ["Can use", isAdmin(who) ? "Everything, with prices and office staff" : "Enquiries, bookings, tours and winners"],
  ];
  return (
    <div className="flex-1 lg:grid lg:grid-cols-[15.5rem_1fr]">
      <div className="sticky top-0 z-30 border-b border-line bg-abyss lg:flex lg:h-dvh lg:flex-col lg:overflow-y-auto lg:border-r lg:border-b-0">
        <div className="flex items-center justify-between gap-2 px-4 pt-3 lg:pt-5 lg:pb-3"><Link href="/admin" aria-label="Admin home" className="inline-block shrink-0 whitespace-nowrap"><Logo /></Link><span className="flex min-w-0 items-center gap-2 lg:hidden">{showBranch && <MyBranch at={at ?? null} small />}<DetailsButton /></span></div>
        {showBranch && <div className="hidden px-3 pb-2 lg:block"><MyBranch at={at ?? null} /></div>}
        <AdminNav groups={groups} />
        <div className="mt-auto hidden gap-3 border-t border-line p-4 text-sm lg:grid">
          <div className="flex items-center gap-3">
            <span aria-hidden="true" className="display grid size-10 shrink-0 place-items-center rounded-full bg-marigold text-lg text-ink">{who.name.trim()[0]?.toUpperCase()}</span>
            <div className="min-w-0 flex-1 leading-snug"><p className="truncate font-semibold">{who.name}</p><p className="text-haze">{isAdmin(who) ? "Admin" : "Office Staff"}</p></div>
            <DetailsButton />
          </div>
          <form action={signOut}><button className="btn btn-line min-h-10 w-full text-sm">Sign out</button></form>
        </div>
      </div>
      <AdminMain>{children}</AdminMain>
      <MyDetails name={who.name} role={isAdmin(who) ? "Admin" : "Office Staff"} rows={rows} note={isAdmin(who) ? "Another admin can change your email or number under Office Staff." : "Something wrong here? Ask an admin to change it."}>
        <form action={signOut} className="mt-5 lg:hidden"><button className="btn btn-line w-full">Sign out</button></form>
      </MyDetails>
    </div>
  );
}
