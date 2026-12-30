@AGENTS.md

# Trip Quickly

Website, traveller bookings and admin panel for a group tour company in Kolkata. `README.md` has the full detail; this file has what you need before changing anything.

## Set up on a new machine

Needs Git, Node.js 22 and pnpm 10. PostgreSQL is not needed: `pnpm db` runs its own copy.

```bash
pnpm install
cp .env.example .env
pnpm db                  # terminal 1: the database, leave it running
pnpm db:setup            # terminal 2, first time only: tables and the original tours
pnpm admin:create "Your Name" you@example.com    # prints a password once, for Staff login
pnpm sample:data         # optional: example enquiries, bookings and trips
pnpm build && pnpm start # http://localhost:3100, or `pnpm dev` while changing code
```

After the first time: `pnpm site` starts the database and the built site together.
After a `git pull`: `pnpm install`, then `pnpm db:setup` with the database running, then `pnpm build`. `db:setup` updates the tables first; if it then says staff have changed content, that is normal and nothing was lost.

**Not in Git, so not on a new machine:** `.env`, the database (`.pgdata`: accounts, bookings, enquiries and every change made in the admin panel), photos uploaded there (`uploads/`) and `backups/`. They hold passwords and people's details. Never commit them.

## Commands

| Command | What it does |
|---|---|
| `pnpm typecheck` | Types |
| `pnpm test` | Unit tests (in-memory database). Run them apart from the browser tests, or they time out |
| `pnpm test:e2e --project=desktop --project=phone` | Public site, against port 3100. First time: `pnpm exec playwright install chromium` |
| `pnpm db:generate` | New migration after changing `src/db/schema.ts` |

- The `admin` browser tests (`admin.spec.ts`, `booking.spec.ts`) change data. Run them only against a copy: set `TEST_URL` and `DATABASE_URL`.
- `pnpm start` serves the last build. Changes show only after `pnpm build` and a restart.
- `pnpm db:setup -- --replace` throws away everything staff changed in the admin panel. Ask first.
- If pages open but logins fail, the database has stopped: run `pnpm db`.

## Where things are

- `src/app` pages. `src/app/admin/(panel)` is the admin panel, its changes go through `src/app/admin/actions.ts`.
- `src/components`: `home`, `tour`, `shell` (header, footer, login), `admin`, `world` (the 3D banner), `chat`.
- `src/lib`: queries, search, booking, login codes (`otp.ts`), `auth.ts`, `admin/`.
- `src/db/schema.ts` and `drizzle/`: tables and migrations.
- `content/`: the first content, loaded once by `pnpm db:setup`. After that the database is the truth.
- `design-options/`: design mock-ups, not part of the site. `sales-app-dark.html` is the planned Android sales app. Do not start building it before the owner approves the design.

## Rules

- Travellers log in with a mobile number and a code, staff with email and password. Both are popups. `/admin` without a login leads to the home page.
- Office staff see only Enquiries, Bookings, Tours and Winners. Admins see everything. Every server action checks this itself.
- Money is stored in paise, as whole numbers. "Today" means today in India (`src/lib/dates.ts`).
- `OTP_ON_SCREEN` and `REVIEWS_SAMPLE` are for testing and work only on localhost. Keep that guard: invented reviews must never reach the public.
- No SMS service is connected yet, so travellers cannot log in on a public address.
- Every page must work at 320px wide, in light and dark, with no sideways scroll and no accessibility problems. The tests check this.
- Write for travellers in short, plain words.
