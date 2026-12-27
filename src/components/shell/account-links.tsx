"use client";
import Link from "next/link";
import { startTransition, useSyncExternalStore } from "react";
import { logOut } from "@/app/account/actions";
import { tint, type Tint } from "@/lib/tints";
import { Briefcase, LogOut, User } from "./icons";
import { openStaffLogin } from "./staff-login";
import { openUserLogin } from "./user-login";

const ROW = "flex w-full items-center gap-3 rounded-xl p-2.5 text-left transition-colors hover:bg-ion/12";
const Door = ({ name, text, color, Icon }: { name: string; text: string; color: Tint; Icon: typeof User }) => (
  <>
    <span style={tint(color)} className="grid size-10 shrink-0 place-items-center rounded-full bg-(--tint) text-ink"><Icon className="size-5" /></span>
    <span><span className="block font-semibold text-frost">{name}</span><span className="block text-sm text-haze">{text}</span></span>
  </>
);
/** Looks at the cookie again whenever the focus moves, which opening a menu always does. */
const onFocus = (look: () => void) => { document.addEventListener("focusin", look); return () => document.removeEventListener("focusin", look); };
/** The two ways in, or My bookings and Log out for a traveller who is logged in. For the header's Login button and the phone menu. Most pages are the same file for everyone, so a small cookie says if a traveller is logged in. */
export const AccountLinks = ({ onPick }: { onPick: () => void }) => {
  const inside = useSyncExternalStore(onFocus, () => /(^|; )tq_in=1/.test(document.cookie), () => false);
  return (
    <ul className="space-y-1">
      <li>
        {/* The menu closes first, so closing a popup puts the focus back on the menu's own button. */}
        {inside ? <Link href="/account" prefetch={false} onClick={onPick} className={ROW}><Door name="My bookings" text="You are logged in" color="sky" Icon={User} /></Link>
          : <button type="button" aria-haspopup="dialog" onClick={() => { onPick(); openUserLogin(); }} className={ROW}><Door name="User login" text="For travellers" color="sky" Icon={User} /></button>}
      </li>
      <li>
        {inside ? <button type="button" onClick={() => { onPick(); startTransition(() => logOut()); }} className={ROW}><Door name="Log out" text="End your login here" color="coral" Icon={LogOut} /></button>
          : <button type="button" aria-haspopup="dialog" onClick={() => { onPick(); openStaffLogin(); }} className={ROW}><Door name="Staff login" text="For the Trip Quickly team" color="teal" Icon={Briefcase} /></button>}
      </li>
    </ul>
  );
};
