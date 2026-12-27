# Admin panel: short design (phase 2)

Status: approved by the owner on 25 December 2026. Extends the website design in this folder.

**Why:** staff change tours, prices, dates and photos and answer enquiries without a developer. The site can go live after this.

**Goals:** enquiry inbox first; tours, departures and all other public content editable; changes show on the site at once; usable on a phone.
**Non-goals:** bookings and payments (phase 3), partners (phase 4), editing page layouts, emails.
**Anti-goals:** staff changing prices; a developer command wiping staff work; admin code slowing the public site.

## Approaches
1. **`/admin` in the same Next.js app (picked):** one codebase, one deploy, shared types.
2. Separate admin app: two codebases to keep in step.
3. Ready-made CMS: ruled out in the main spec.

## Decisions
- **Login:** Better Auth, email and password, no public sign-up and no public auth address: sign-in goes through our own rate-limited server action. The first admin is made by `pnpm admin:create`.
- **Roles:** `staff` do enquiries and content. `admin` also sets prices (tours, group prices, departures, hotels), manages staff and reads the change log. Checked on the server in every page and action.
- **Publishing:** draft, published, archived. A tour needs a price, a stop and a day plan to be published. Tours are archived, never deleted.
- **Two people editing one tour:** the second save is refused with a message, not silently overwritten.
- **Change log:** every content, price and staff change, with old and new values for prices. Customers' details are never copied into it.
- **Photos:** shrunk in the browser, re-encoded on the server (metadata removed), served from `/uploads`. Disk locally, Cloudflare R2 when its settings exist.
- **Categories** move to the database. The nine built-in ones can be renamed but not deleted, because pages link to them.
- **`pnpm db:setup`** refuses to replace content once staff have changed any, unless `--replace` is given.
- **Notices** are left out, because the public Notices page was removed the same day. The table stays for later.
