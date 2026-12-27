"use client";
import { useRouter } from "next/navigation";
import { signIn, staffInside } from "@/app/admin/actions";
import { AdminForm, Field, Password } from "@/components/admin/form";
import { Popup, PopupBody } from "./popup";

const EVENT = "staff-login";
export const openStaffLogin = () => dispatchEvent(new CustomEvent(EVENT));

/** The staff login popup. This is the only way into the admin panel; someone already signed in goes straight there. */
export function StaffLogin() {
  const router = useRouter();
  return (
    // If the check fails, the form is still there.
    <Popup event={EVENT} labelId="staff-login" onShow={(_, isOpen) => { staffInside().then((inside) => { if (inside && isOpen()) router.push("/admin"); }, () => {}); }}>
      {() => (
        <PopupBody id="staff-login" title="Staff login" lead="For staff and admins. Use your work email and password.">
          <AdminForm action={signIn} submit="Log in" busy="Checking" plain>
            <Field name="email" label="Email" type="email" inputMode="email" autoComplete="username" placeholder="name@example.com" maxLength={200} />
            <Password name="password" label="Password" autoComplete="current-password" />
          </AdminForm>
          <p className="mt-6 text-sm text-haze">Forgot your password? Ask an admin to set a new one.</p>
        </PopupBody>
      )}
    </Popup>
  );
}
