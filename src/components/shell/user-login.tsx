"use client";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { checkUserCode, saveMyName, sendUserCode, travellerInside } from "@/app/account/actions";
import { CodeLogin } from "./code-login";
import { Popup } from "./popup";

const EVENT = "user-login";
type Ask = { /** Where to go afterwards. */ next: string };
export const openUserLogin = (ask: Ask = { next: "/account" }) => dispatchEvent(new CustomEvent<Ask>(EVENT, { detail: ask }));

/**
 * The traveller's login popup. A new number gets an account, so there is nothing separate to register. There is no login
 * page: a page that needs a login sends people to one that anyone can see, with ?login=in or book at the end, and the popup opens there.
 */
export function UserLogin() {
  const router = useRouter(), path = usePathname(), asked = useSearchParams().get("login");
  useEffect(() => {
    if (!asked) return;
    const url = new URL(location.href);
    url.searchParams.delete("login");
    history.replaceState(null, "", url); // So reloading or sharing the page does not open it again.
    openUserLogin({ next: asked === "book" ? `${path}/book` : "/account" });
  }, [asked, path]);
  return (
    <Popup<Ask> event={EVENT} labelId="user-login" onShow={({ next }, isOpen) => { travellerInside().then((inside) => { if (inside && isOpen()) router.push(next); }, () => {}); }}>
      {({ next }) => (
        <CodeLogin id="user-login" title="User login" next={next} send={sendUserCode} check={checkUserCode} saveName={saveMyName}
          lead={next === "/account" ? "See your bookings and book your next tour. New here? Use the same form." : "Log in to book this tour. New here? Use the same form."} />
      )}
    </Popup>
  );
}
