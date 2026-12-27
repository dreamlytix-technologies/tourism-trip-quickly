// Example enquiries, bookings and trips for the admin panel: pnpm sample:data
// Run it again to move the dates up to today. Take them all out with: pnpm sample:data --remove
import { Client } from "pg";
if (!process.env.DATABASE_URL) process.loadEnvFile(".env");
const url = process.env.DATABASE_URL!, remove = process.argv.includes("--remove");
if (!remove && !["localhost", "127.0.0.1", "[::1]"].includes(new URL(url).hostname)) { console.error("Samples are only for a database on this computer."); process.exit(1); }
const db = new Client({ connectionString: url });
/** Every sample has one of these ids, so removing them can never touch a real one. */
const key = (n: number) => `5a3b1e00-0000-4000-8000-${String(n).padStart(12, "0")}`;
const day = (n: number) => new Date(Date.now() + 5.5 * 3_600_000 + n * 86_400_000).toISOString().slice(0, 10);
const ago = (days: number) => new Date(Date.now() - days * 86_400_000);
// Not real numbers: nobody can be called or messaged by mistake.
const phone = (n: number) => `00000 ${String(n).padStart(5, "0")}`;

const enquiries = [
  ["Sample Ananya", "new", "Kashmir, 10 days", 4, "Is there a departure in the school holidays? We are two adults and two children.", null, 0.1, "Dumdum", null],
  ["Sample Rahul", "contacted", "Goa, 9 days", 2, "Please share the hotel names and the train details.", "Sent the plan on WhatsApp. Call again on Monday.", 2, "Howrah", "rahul@example.com"],
  ["Sample Mitali", "closed", "Darjeeling, 3 days", 6, "Can we add one more night?", "Booked at the Head Office.", 9, "Dumdum", null],
  ["Sample Debjani", "new", "Bali, 6 days", 2, "We are planning our honeymoon in March. Is the visa included?", null, 0.3, "Barasat", "debjani@example.com"],
  ["Sample Subhajit", "new", "Kedarnath, 9 days", 5, "My parents are above 65. Can a pony or helicopter be arranged?", null, 0.8, "Berhampore", null],
  ["Sample Rituparna", "new", "Andaman, 7 days", 3, "Do we fly from Kolkata? Please send the full cost for three.", null, 1.2, "Behala", "rituparna@example.com"],
  ["Sample Imran", "new", "Leh Ladakh, 14 days", 8, "We are a group of friends. Is there a group price?", null, 1.6, "Asansol", null],
  ["Sample Moumita", "contacted", "Kerala, 10 days", 4, "Is the houseboat stay for one night or two?", "Called. She will confirm after talking to her family.", 3, "Ranaghat", null],
] as const;
/** The confirmed ones make the current, upcoming and past trips. */
const bookings = [
  ["Sample Sourav", "requested", "bali-6d", 45, 2, "Window seats together, please.", null, 0.2, "Howrah"],
  ["Sample Priya", "confirmed", "kashmir-10d", -3, 4, null, "Full payment received.", 30, "Dumdum"],
  ["Sample Arindam", "confirmed", "goa-9d", 14, 3, "One vegetarian meal.", "Advance received.", 6, "Barasat"],
  ["Sample Kaushik", "confirmed", "darjeeling-3d", -20, 5, null, "Trip went well.", 40, "Berhampore"],
  ["Sample Tanushree", "cancelled", "andaman-7d", 30, 2, null, "Dates did not suit them.", 5, "Asansol"],
] as const;

await db.connect();
try {
  await db.query("begin");
  // The staff member goes only from trips that have no real booking.
  await db.query(`delete from trip_staff t using booking b where b.tour_id = t.tour_id and b.depart_on = t.start and b.submission_id::text like '5a3b1e00-0000-4000-8000-%'
    and not exists (select 1 from booking r where r.tour_id = t.tour_id and r.depart_on = t.start and r.submission_id::text not like '5a3b1e00-0000-4000-8000-%')`);
  for (const table of ["enquiry", "booking"]) await db.query(`delete from ${table} where submission_id::text like '5a3b1e00-0000-4000-8000-%'`);
  if (!remove) {
    for (const [i, [name, status, subject, travellers, message, note, days, branch, email]] of enquiries.entries())
      await db.query("insert into enquiry (submission_id, name, phone, message, subject, travellers, source, note, ip_hash, status, created_at, branch, email) values ($1,$2,$3,$4,$5,$6,'/',$7,'sample',$8,$9,$10,$11)", [key(i + 1), name, phone(i + 1), message, subject, travellers, note, status, ago(days), branch, email]);
    for (const [i, [name, status, slug, leaves, travellers, message, note, days, branch]] of bookings.entries()) {
      const { rowCount } = await db.query(`insert into booking (submission_id, tour_id, tour_slug, tour_title, days, depart_on, date_open, travellers, price_paise, name, phone, message, note, status, created_at, branch)
        select $1, id, slug, title, days, $2, false, $3, sale_paise, $4, $5, $6, $7, $8, $9, $11 from tour where slug = $10`, [key(i + 11), day(leaves), travellers, name, phone(i + 11), message, note, status, ago(days), slug, branch]);
      if (!rowCount) throw new Error(`There is no tour called ${slug}.`);
    }
    // The demo staff member looks after the sample trips, if that account is there.
    await db.query(`insert into trip_staff (tour_id, start, user_id) select distinct b.tour_id, b.depart_on, u.id from booking b join "user" u on u.name = 'Demo Staff' and u.role = 'staff'
      where b.status = 'confirmed' and b.submission_id::text like '5a3b1e00-0000-4000-8000-%' on conflict do nothing`);
  }
  await db.query("commit");
  console.log(remove ? "Samples removed." : `Added ${enquiries.length} enquiries and ${bookings.length} bookings, all named "Sample".`);
} catch (e) { await db.query("rollback"); console.error("Nothing changed:", e instanceof Error ? e.message : e); process.exitCode = 1; }
await db.end();
