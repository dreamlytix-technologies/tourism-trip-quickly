// Makes an admin account: pnpm admin:create "Full Name" name@example.com [9876543210]
// If someone on the staff list already has that email or number, they get the email and a new password instead, for when nobody can log in.
// It prints the password once. Use it with Staff login on the website, then change it under "Your details".
import { randomBytes } from "node:crypto";
import { eq, or } from "drizzle-orm";
import { z } from "zod";
if (!process.env.DATABASE_URL) process.loadEnvFile(".env");
const [name, typed = "", number] = process.argv.slice(2).filter((a) => a !== "--");
const { toPhone } = await import("../src/lib/admin/fields");
const email = typed.trim().toLowerCase(), phoneNumber = number ? toPhone(number) : undefined;
if (!name || !z.email().safeParse(email).success || phoneNumber === null) { console.error('Use: pnpm admin:create "Full Name" name@example.com [9876543210]'); process.exit(1); }
const { auth } = await import("../src/lib/auth");
const { db, pool } = await import("../src/db/client");
const { user } = await import("../src/db/schema");
const password = randomBytes(12).toString("base64url"), phone = phoneNumber ? { phoneNumber, phoneNumberVerified: true } : {};
try {
  const had = await db().select().from(user).where(or(eq(user.email, email), phoneNumber ? eq(user.phoneNumber, phoneNumber) : undefined));
  if (had.length > 1) throw new Error("The email and the number belong to two different accounts.");
  const u = had[0];
  if (u?.role === "customer") throw new Error("This is a traveller's account. Add them under Staff in the admin panel, or use another email.");
  if (u) {
    const { password: tool, internalAdapter: store } = await auth().$context, hash = await tool.hash(password);
    if (await store.findCredentialAccount(u.id)) await store.updatePassword(u.id, hash);
    else await store.createAccount({ userId: u.id, providerId: "credential", accountId: u.id, password: hash });
    await db().update(user).set({ email, ...phone }).where(eq(user.id, u.id));
    await store.deleteUserSessions(u.id);
    console.log(`${u.name} (${u.role}) has a new login and is signed out everywhere.`);
  } else {
    await auth().api.createUser({ body: { name, email, password, role: "admin", data: phone } });
    console.log(`Admin account made for ${name}.`);
  }
  console.log(`Email:    ${email}\nPassword: ${password}`);
} catch (e) {
  console.error("Not made:", e instanceof Error ? e.message : e);
  process.exitCode = 1;
}
await pool().end();
