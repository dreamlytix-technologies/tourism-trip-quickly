# Trip Quickly: new website design

Status: awaiting approval. "Agreed" marks what the client side decided; "Proposed" marks our calls.

## 1. Intent

Trip Quickly is a Bengal-based group tour operator (head office Dumdum, Kolkata; corporate office Raghunathganj; branches across West Bengal and one in Bangladesh). Its WordPress site is dated, has stale departures and cannot be kept tidy. The owner wants a modern, futuristic, attractive replacement, built from scratch (Agreed).

Main visitors (Proposed): Bengali families, couples and pilgrims, mostly on mid-range Android phones, who compare price, dates and what is included, then call, WhatsApp or book.

## 2. Goals, non-goals, anti-goals

**Goals**
- A visitor finds a suitable tour and sees price, dates and inclusions within a minute.
- Every tour offers two actions: enquire on WhatsApp, or book online (from phase 3).
- Staff change prices, dates, offers and photos without a developer.
- Customers book and pay in instalments; partners log in to see their bookings.

**Non-goals (first release)**
- Native apps, live flight/train/hotel inventory, multi-currency, blog.
- Bengali translation. Text is kept in one place so it can be added later.
- Importing existing users, partners or bookings from WordPress.

**Anti-goals**
- Effects that make the site slow on a cheap phone or hide the price.
- Invented facts: no made-up counts, reviews, dates or awards.
- A general-purpose CMS (Agreed: no CMS).

## 3. Approaches considered

| Approach | Trade-off | Result |
|---|---|---|
| Next.js + custom admin + PostgreSQL | More to build; exact fit, one codebase | **Picked** |
| Next.js + Payload CMS | Admin mostly ready-made | Rejected: no CMS |
| Next.js + existing WordPress | Familiar admin; two systems, messy data | Rejected: build from scratch |
| Astro static | Fastest and cheapest; weak fit for logins and payments | Rejected |

MongoDB was considered for the database. PostgreSQL was picked (Agreed).

## 4. Stack (Agreed)

Next.js (App Router) + TypeScript; Tailwind CSS with custom components; Motion; React Three Fiber; PostgreSQL + Drizzle; Better Auth; Razorpay; Cloudflare R2 for uploads; Vercel + managed Postgres. Use current stable versions.

Local development must work with no paid account: local Postgres, local-disk image storage, Razorpay test keys or a clearly labelled fake payment provider, and emails written to the console.

## 5. Look and feel: one flight from snow to sea (fifth version, after feedback)

The home page is a flight through one realistic 3D world: land shaped by simulated rain, scanned rock, snow, grass and trees, photographed skies, and water with real depth. A light aircraft follows a river from Himalayan snow, past tea hills and temple towns, to the beach and islands abroad.

- **Opening:** the snow line, a search form, and a carousel of six tours shown as postcards.
- **Panels:** each opens with a real photo of the destination.
- **Stops:** scrolling moves the plane to Snow, Hills, Temples, Beaches and Abroad. Each has a panel with three real tours, their prices and a link to all of that kind. The plane keeps to the side without words.
- **Controls:** a "Fly to" menu, and a barrel roll on desktop. No pause buttons, at the owner's request; the device's reduced-motion setting still stops all movement. Normal scrolling is never taken over.
- **Modes:** light is day and dark is night, with stars and lit windows. The site follows the device until a visitor chooses.
- **Header:** plain links, no dropdowns. Domestic and International are pages: a search, region tiles, every tour by region, then all places with their lowest price. There is no tours page at all: search results show on Domestic and International, and the old `/tours` address forwards to whichever has more matches. Each tour keeps its own page at `/tours/<name>`. Regions are set in `src/lib/areas.ts`.
- **Other pages:** each opens on a banner about that page (real photos, printed photos, a price tag, an office map or the payment steps) and ends with a large photo link to a natural next page. Tour pages open on a photo of the destination.
- **What travellers say:** a row of coloured cards to swipe. Live Google reviews when the key is set (`/api/reviews`), otherwise our own comments, never labelled as Google.
- **Chat bot (Tuki):** on every public page. Answers are scripted for now (`src/lib/chat.ts`) from the site's own tours, prices, terms and branches. To connect an AI service, change only `src/app/api/chat/route.ts`, keep the `ChatReply` shape, and add a limit per visitor.
- **Footer:** a curved, moving sea with a plane looping above it. It moves only on screen, and is still with reduced motion.
- **Colour:** pale sky `#eef6ff` or night `#0c1033` pages, with seven bright colours that carry ink `#1d1747` text. Each kind of trip keeps one colour (`src/lib/tints.ts`). Coral is the main action.
- **Type:** Baloo Da 2 for headings, which has matching Bengali letters, and Hind Siliguri for reading.
- **Avoid:** small capital labels, neon glow, scroll hijacking, autoplay sound.

**Limits:** 3D loads after the page is usable, only on the home page. Weak devices, data saver, no WebGL and reduced-motion settings get still pictures with the same links. Targets on a mid-range phone: largest content under 2.5s, layout shift under 0.1. Accessibility target: WCAG 2.2 AA.

## 6. Pages

**Public:** home; domestic; international; tour search results (search and filter by place, region, category, budget, length, month); tour detail (route, itinerary, included/excluded, departures, payment and cancellation terms, WhatsApp, book); hotels; offers; gallery; about; branches (no enquiry form and no contact page; the form is on tour pages only); privacy, terms, cancellation; 404.

**Account:** sign up, log in, reset password; my bookings; booking detail with payment schedule.

**Partner:** log in; bookings credited to them; create a booking or enquiry for a customer. Partners are created by an admin.

**Admin:** tours, departures, categories, offers, hotels, gallery, notices, branches, testimonials, enquiries, bookings and payments, partners, staff.

**Hotels** are enquiry-only in this release (Proposed): the current list is a small set of Kashmir hotels with rates that vary by season.

**SEO:** old `/tour/...` addresses redirect to the matching new page; sitemap; structured data for tours and branches.

## 7. Data

- **tour**: title, slug, category links, national/international, days, nights, route stops (name, coordinates), itinerary days, included, excluded, list price, sale price, peak-season note, images, status (draft/published/archived)
- **departure**: tour, date, optional price override, seats total, status
- **offer**: title, banner, start/end dates, linked tours. It is a promotion only; the discount is the tour's sale price. No coupon codes.
- **hotel**, **gallery item**, **notice**, **branch**, **testimonial**
- **enquiry**: contact details, tour or hotel, preferred branch (optional), message, source, status. All go to one central inbox and the main WhatsApp number (+91 95471 42736), as today
- **user**: role `customer`, `partner`, `staff` (enquiries, bookings, tour content) or `admin` (also prices, payments, partners, staff). Staff see all branches in this release; **partner profile**: partner code, branch
- **booking**: customer, partner (optional), departure, travellers, contact, copied price and terms, total, status
- **instalment**: booking, amount, due date, status
- **booking extra**: booking, description, amount, added by
- **payment**: instalment, method (Razorpay, cash, bank transfer), reference ids, amount, status, recorded by, raw event id (unique)

Money is stored in whole paise. A booking copies the price and terms at purchase, so later edits never change it.

## 8. Booking and payment rules

- Prices are per person on a sharing basis, one price for every traveller, with taxes noted as "confirm at booking" (Proposed; the current site does not say). **The owner must confirm sharing, child rates and GST before phase 3.** One price per tour or departure is enough for phase 1.
- Instalments follow the published policy: 25% at booking, 25% by 60 days before departure, 25% by 30 days, 25% by 7 days. Any instalment already due at booking time is added to the first payment.
- Statuses: pending payment → confirmed (first payment received) → fully paid → completed, or cancelled.
- Seats are held for 15 minutes during checkout. Seat counts are checked inside a database transaction, so a departure cannot be oversold.
- Only a verified Razorpay webhook or server-side signature check marks a payment as paid. Repeated webhooks have no extra effect.
- Tours with no future departure show "Ask for dates" and cannot be booked online.
- Published cancellation charges: more than 30 days before departure 0%; 16-30 days 25%; 8-15 days 50%; 4-7 days 75%; 3 days or fewer 100%. Train and flight cancellation charges apply separately. Day 30 is treated as 16-30 (Proposed). The site does not say whether the percentage is of the tour total; we assume it is, and **the owner must confirm.**
- Cancellation is requested by the customer and processed by an admin. The published charges (0/25/50/75/100%) are calculated and shown; refunds are issued manually in Razorpay in this release.
- Flight, AC train and peak-season extras are quoted by staff, then added to the booking as extras due with the next unpaid instalment.
- Staff can enter branch bookings and admins can record cash or bank payments, so seat counts include offline sales.
- An overdue instalment is marked overdue and emailed to the customer and staff by a daily job. Nothing is cancelled automatically (Proposed).

## 9. Security

Role checks on the server for every admin, partner and account action; customers and partners can read only their own bookings; validated input; rate limits on login and enquiry forms; signed, size-limited image uploads; admin changes to prices, bookings and payments are logged; secrets only in environment variables.

## 10. Content

- An import script reads the public pages at https://tripquickly.in/ (tour list: `/wp-sitemap-posts-tour-1.xml`) and brings tour text into the database once. There are 76 tour pages. `test` is dropped. Tours with the same destination and length are merged, keeping the one linked from the current home page, or else the newest; different lengths stay separate. The merge list is shown for review before import, and also drives the redirects.
- Prices are imported as currently published. Past departure dates are not imported.
- Spelling is corrected ("Gallery", "Message", "Sundarbans").
- Existing tour photos are only 400×270, too small for large displays. They are used at card size; large areas use the globe, route graphics or licensed stock photos, with credits recorded.
- The current site's counters load as zero in the page source, so no totals are shown until the owner supplies them.

**Needed from the owner before launch:** new departure dates and seats, confirmed prices, Razorpay account, larger logo and photos, domain access, reviewed legal pages, and what partners need (commission, credit).

## 11. Phases

1. **Public website**, with seeded content and enquiries saved to the database.
2. **Admin panel** and staff login. *The site can go live here.*
3. **Customer accounts, booking and payments.**
4. **Partner portal**, with scope confirmed by the owner first.

Each phase gets its own implementation plan. Phase 1 is planned first.

## 12. Testing

Unit tests for instalments, cancellation charges and seat rules; database tests for overselling and repeated webhooks; permission tests for each role; browser tests for search, enquiry, booking and admin tour editing; visual checks on phone and desktop; accessibility and performance checks on key pages.

## 13. Left to the builder

File structure, component design, exact fonts within section 5, animation timing, map geometry source, test tools, and managed Postgres provider.
