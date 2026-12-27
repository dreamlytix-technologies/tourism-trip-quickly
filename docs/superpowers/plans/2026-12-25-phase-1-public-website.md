# Phase 1: Public Website Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A complete public Trip Quickly website with real, cleaned tour content and enquiries saved to PostgreSQL.

**Architecture:** One Next.js App Router project. Server components read PostgreSQL through small query modules in `src/lib`; browser code is limited to search filters, the globe, menus and the enquiry form. A one-off importer turns the old site into a reviewable JSON file, and a repeatable seed loads it.

**Tech Stack:** Next.js 16, React 19, TypeScript, Tailwind CSS 4, Motion, React Three Fiber, Drizzle, PostgreSQL (`embedded-postgres` locally), Zod, Vitest, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-25-trip-quickly-website-design.md`

## Global Constraints

- Look, colours and fonts: section 5 of the spec. Tasks 4 and 5 below record the first version, which was redesigned.
- Money is integer paise. Main WhatsApp and phone: `919547142736`.
- No invented counts, reviews, dates or awards. Tours without a future departure show "Ask for dates".
- Hotels are enquiry-only. No coupon codes. No booking or login links until their phase exists.
- 3D only on the home page, after main content; still image for no WebGL, low-power or reduced motion.
- No country borders on any map (India regulates how its borders are drawn): land dots and points only.
- WCAG 2.2 AA; LCP under 2.5s and CLS under 0.1 on a mid-range phone.
- No git commits unless the owner of this workspace asks.

## Review Focus

1. A departure date passes after the page is built: it must disappear, using India time, not server time.
2. Search text with odd case, spelling or symbols (`kashmir `, `%`, `vizag`): sensible results or a helpful empty state, never an error.
3. A double-clicked, automated or oversized enquiry: one saved record, clear errors, text kept in the form.
4. Old links with or without a trailing slash, including merged tours: land on the right tour in one permanent redirect.
5. A tour with no photo, no route map position or one stop (Maldives): page still looks complete.

## Files

- `scripts/import-site.ts` old site → `content/site.json` + `public/media/`; `scripts/seed.ts`; `scripts/db.ts` local Postgres; `scripts/globe.ts` land dots + still image
- `src/db/schema.ts`, `src/db/client.ts`, `drizzle/`
- `src/lib/`: `clean.ts`, `merge.ts`, `places.ts`, `search.ts`, `dates.ts`, `format.ts`, `queries.ts`, `enquiry.ts`, `site.ts`
- `src/components/`: `shell/`, `tour/`, `globe/`, `enquiry-form.tsx`
- `src/app/`: one folder per page in spec section 6 (public list)
- `tests/unit/`, `tests/e2e/`

---

### Task 1: Data foundation

**Produces:** tables `tour`, `departure`, `tour_redirect`, `offer`, `hotel`, `gallery_album`, `notice`, `branch`, `testimonial`, `enquiry`; `cleanText(s: string): string`; `mergeTours(raw: RawTour[]): { kept: RawTour[]; redirects: Record<string,string>; report: MergeLine[] }`; `findPlace(name: string): Place | null`; `upcoming(dates: string[], now?: Date): string[]`.

- [ ] Tests: `cleanText("Gellery Sringar sightseen")` → `"Gallery Srinagar sightseeing"`; merge keeps `andaman-5` over `andaman` (7 days), keeps Goa 5/6/8/9 days apart, drops `test`, and every other old slug maps to a kept tour; every route stop in `content/site.json` resolves through `findPlace` or is on an explicit unmapped list; `upcoming(["2026-12-25"], 25 Dec 23:00 IST)` keeps the date and drops it at 00:01 IST on 26 Dec.
- [ ] Run, see failures, implement, run to green.
- [ ] Run importer and seed twice; the second run leaves the same row counts.

### Task 2: Search

**Consumes:** `TourCard` from `queries.ts`. **Produces:** `parseFilters(params): Filters`; `filterTours(tours: TourCard[], f: Filters): TourCard[]`.

- [ ] Tests: `" KASHMIR "` finds Kashmir; `"vizag"` finds Visakhapatnam; `"%"` returns none; budget, length, region and category combine; month applies only to future departures; junk values are ignored.
- [ ] Implement to green.

### Task 3: Enquiries

**Produces:** `enquirySchema`; `saveEnquiry(db, input, ipHash): Promise<{ ok: true } | { ok: false; reason: "rate" }>`; server action `submitEnquiry`.

- [ ] Tests (PGlite): valid Indian and Bangladeshi numbers accepted, letters rejected; message over 2000 characters rejected; same submission id twice saves once; sixth enquiry from one address within an hour is refused; filled honeypot saves nothing.
- [ ] Implement to green.

### Task 4: Shell and shared tour components

- [ ] Fonts Archivo (width axis) and B612 Mono; colour tokens; header, footer, mobile menu, skip link, phone-bottom WhatsApp/call bar.
- [ ] `BoardingPass`, `DepartureBoard`, `RouteMap`, `RouteLine`, `EnquiryForm`.

### Task 5: Home and globe

- [ ] `Globe` with land dots, Kolkata glow, arcs, selectable destinations; still SVG first, canvas fades in when allowed; paused off-screen.
- [ ] Night-to-daylight scroll, search, offers, departure board, categories, testimonials, branches.

### Task 6: Remaining pages

- [ ] Tours, tour detail, hotels, offers, gallery, about, branches, notices, privacy, terms, cancellation, contact, 404.
- [ ] Redirects for `/tour/*`, `/holiday`, `/hotel`, `/offer`, `/about-us`, `/privacy-policy`, `/terms-and-conditions`, `/cancellation-and-refund`; sitemap, robots, structured data.

### Task 7: Verify

- [ ] Playwright on the production build, desktop and phone: search → tour → enquiry saved; old link redirect; keyboard menu; reduced motion shows the still globe; axe finds no serious issues on key pages; no console errors or sideways scroll.
- [ ] Review screenshots of every page type at both sizes; Lighthouse on home and a tour page.
- [ ] README with setup steps. Fresh reviewer reads the whole result; fix what matters.
