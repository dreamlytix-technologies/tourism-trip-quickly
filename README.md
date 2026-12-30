# Trip Quickly website

Next.js, TypeScript, Tailwind CSS, React Three Fiber, Drizzle and PostgreSQL. The public website and its admin panel (`/admin`).

## Run it on your computer

Needs Node.js 22 and pnpm. No Docker or separate PostgreSQL install.

```bash
pnpm install
cp .env.example .env
pnpm db                 # terminal 1: starts PostgreSQL, leave it running
pnpm db:setup           # terminal 2: creates tables and loads the tours
pnpm dev                # http://localhost:3100
pnpm admin:create "Your Name" name@example.com   # an admin; prints a password once
```

After a `pnpm build`, `pnpm site` starts the database and the built site together. Ctrl+C stops both.

## Checks

`pnpm typecheck`, `pnpm test`, then `pnpm build` and `pnpm test:e2e` (first time: `pnpm exec playwright install chromium`).

## Admin panel

Staff sign in with **Staff login** in the website's login menu, which opens `/admin`. Without signing in, `/admin` only leads to the home page. Enquiries open first; tours, dates, offers, hotels, gallery, branches and kinds of trip are in the menu. Changes show on the site at once.

- **Office staff** see only Enquiries, Bookings, Tours and Winners, where Tours lists the current, upcoming and past trips with who is on them. **Admins** see everything: they also change tours, prices and other content, manage staff and read the change log. Both use the same Staff login, with an email and password; the account decides. Admins add people under Office Staff with an email, a mobile number, a first password and a branch, all required, which that person sees highlighted on every admin page. Everyone signs in again once a week.
- People change their own password under **Your details**. An admin sets a new one, or a new email, under Office Staff; that signs the person out everywhere. **Delete** there removes an account for good; **Switch account off** only stops the login. If no admin can log in, run `pnpm admin:create "Name" their@email` to give that account a new password. An old account that only has a number: put the number at the end.
- Five wrong passwords in 15 minutes stop further tries for that email from that address.
- **Gifts:** an offer can carry a gift, such as a trolley bag, for the first so many bookings. Each confirmed booking on this site that qualifies takes one; add the ones won at branches under **Winners**. The gift shows on the home page, Offers, tour pages and the booking form, and stops being promised when none are left. `scripts/trolley.ts` draws the bag. The Prime Tourist card and earlier gifts come from the owner's YouTube videos and are in `src/components/offers`.
- **Winners** lists everyone who won a gift or a lucky draw, for office staff and admins. A confirmed booking that earns a gift appears by itself, also when it was confirmed before the offer was saved; cancelling it passes the gift to the next in line, unless it was already given. Staff press **Mark as given** when they hand it over. Admins add people who booked at a branch, and pick lucky draw winners: at random from the offer's confirmed bookings of any size and the people added by hand for its gift, one entry for each mobile number. Travellers see their own prize under My bookings; names are not published. An offer with winners cannot be removed, only ended.
- Uploaded photos are kept in `uploads/` on this computer, or in Cloudflare R2 when the four `R2_` settings are in `.env`. A host such as Vercel does not keep files, so R2 is needed there. Back up `uploads/` with the database.
- `pnpm db:setup` updates the tables. It refuses to reload the content once staff have changed any. `-- --replace` reloads it anyway and **loses their changes**.

## Traveller accounts and bookings

Travellers log in with a mobile number in a popup, from **User login** in the login menu or **Book this tour** on any tour page. There is no login page: `/login` and `/register` open the popup on the home page. A new number gets an account and is asked for a name. A booking is a request: nothing is paid online. Staff confirm or cancel it under **Bookings** in the admin panel, and the traveller sees the new status at `/account`.

- If a tour has open departures, travellers choose one of those, and its seat limit is kept. If it has none, they ask for a date.
- Traveller accounts never open the admin panel.
- The `admin` browser tests change the database. To run them on a copy, serve a second build against another database and set `TEST_URL` and `DATABASE_URL`.

## Mobile codes

Travellers log in with a 6-digit code. Staff and admins do not: a code for a number on the staff list never logs in, and sends them to Staff login. It works once, for 5 minutes, and stops after 3 wrong tries. One number can ask for 5 codes an hour. Indian and Bangladeshi mobile numbers work.

**No SMS service is connected yet.** With `OTP_ON_SCREEN=1` and `SITE_URL` on localhost, the code shows in the popup, so anyone who can open the site can log in as any number: use it for testing only. The demo number 9000000000 (traveller) always gets `123456` in this mode. To send real codes, connect a service in `deliver` in `src/lib/otp.ts`. Until then nobody can log in on a public address.

## Content files

`content/site.json` and `content/company.ts` hold the first content, loaded once by `pnpm db:setup`. After that, use the admin panel.

- Destination photos and their credits are in `content/photos.json`. They come from Wikimedia Commons under open licences, so keep the credits page and the credit line on each tour. The line goes away by itself when a tour's photo is changed.
- The home banner shows the tours in `BANNER` in `src/app/page.tsx`.
- After changing the 3D world (`src/components/world`), run `pnpm world` with the site running, then rebuild. It refreshes the still pictures and the share image.
- The land, skies, trees and materials in `public/world/land` are made by the scripts in `scripts/world-bake` (run `land.ts`, `pictures.ts` and `trees.ts`, then `small.ts`). The downloaded originals are free CC0 files from polyhaven.com and are not kept in the project; each script names the ones it needs.
- `pnpm run import` re-reads the old site and **overwrites** `content/site.json`.

## Google reviews

The home page shows live Google reviews once two settings are in `.env` (then restart the site):

1. In Google Cloud, make a project with billing on, enable **Places API (New)** and create an API key limited to that API. Put it in `GOOGLE_MAPS_API_KEY`.
2. Find the business with Google's [Place ID Finder](https://developers.google.com/maps/documentation/places/web-service/place-id) and put its ID in `GOOGLE_PLACE_IDS`. Several branches: separate them with commas.
3. Set a daily quota on the API in Google Cloud. Each view of the section makes one request per place ID. Google lists 1,000 free a month, then $25 per 1,000 (December 2026; check its pricing page).

Google chooses the reviews (up to five per place), and its rules do not allow saving them, hiding bad ones silently or changing their words. With `REVIEWS_SAMPLE=1` and `SITE_URL` on localhost, made-up sample reviews show until the key is set; they never show on a public address. Without any of these settings, or if Google fails, the comments in `content/company.ts` show instead.

## Go live

Before copying a local database anywhere, run `pnpm sample:data --remove`: it takes out the example enquiries and bookings that `pnpm sample:data` adds.

Set `DATABASE_URL`, `SITE_URL` (`https://tripquickly.in`), long random texts for `ENQUIRY_SALT` and `AUTH_SECRET`, and the `R2_` settings. Run `pnpm db:setup` and `pnpm admin:create` once against that database, then deploy.
