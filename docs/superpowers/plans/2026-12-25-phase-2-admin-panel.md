# Phase 2: Admin Panel Implementation Plan

**Goal:** Staff run the public site's content and enquiries from `/admin`.
**Architecture:** Server components read, server actions write; rules live in `src/lib/admin/*` functions that take a database, so they are tested with PGlite. Simple content types share one described form.
**Spec:** `docs/superpowers/specs/2026-12-25-admin-panel-design.md`
**Constraints:** money is whole paise; dates use India time; no commits unless asked; WCAG 2.2 AA; build in the separate copy on ports 3200 and 5440.

## Review focus
1. Staff posting price fields by hand: ignored on the server.
2. Someone signed out or deactivated while a page is open: the next save is refused.
3. Two people saving the same tour: the second is told, nothing is lost silently.
4. Odd input (`14,990`, `₹`, blank lines, unknown places, a duplicate date): understood, or a clear message with the typing kept.
5. A file that is not a picture, or is too big: refused with a reason.

## Tasks
- [x] 1. Tables and migration: login tables, `category`, `audit`, `login_attempt`, `enquiry.note`; `db:setup` guard; `admin:create`.
- [x] 2. Login, roles, attempt limits, sessions. Tests: limits, role checks, deactivated account.
- [x] 3. Tours, prices, departures, publishing. Tests: price role rule, edit conflict, publish rules, duplicate date.
- [x] 4. Enquiries inbox: status, search, note, call, WhatsApp.
- [x] 5. Other content through shared forms; categories used by the public pages.
- [x] 6. Photos: upload, storage, serving, credits only for the photo they belong to.
- [x] 7. Staff accounts and change log.
- [x] 8. Browser tests, accessibility, phone layout, README; then merge into the main folder.
