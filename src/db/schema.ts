import { boolean, date, index, integer, jsonb, pgEnum, pgTable, serial, text, timestamp, uniqueIndex, uuid, primaryKey } from "drizzle-orm/pg-core";

export type Stop = { name: string; lat: number | null; lng: number | null };
export type GroupPrice = { people: number; paise: number };
export type DayPlan = { day: number; text: string };

export const region = pgEnum("region", ["national", "international"]);
export const travelMode = pgEnum("travel_mode", ["train", "flight", "join"]);
export const tourStatus = pgEnum("tour_status", ["draft", "published", "archived"]);
export const enquiryStatus = pgEnum("enquiry_status", ["new", "contacted", "closed"]);
export const bookingStatus = pgEnum("booking_status", ["requested", "confirmed", "cancelled"]);

export const tour = pgTable("tour", {
  id: serial().primaryKey(),
  slug: text().notNull().unique(),
  title: text().notNull(),
  region: region().notNull(),
  mode: travelMode().notNull(),
  days: integer().notNull(),
  nights: integer().notNull(),
  hub: text().notNull(),
  stops: jsonb().$type<Stop[]>().notNull(),
  itinerary: jsonb().$type<DayPlan[]>().notNull(),
  included: jsonb().$type<string[]>().notNull(),
  excluded: jsonb().$type<string[]>().notNull(),
  categories: jsonb().$type<string[]>().notNull(),
  listPaise: integer().notNull(),
  salePaise: integer().notNull(),
  terms: text().$type<"standard" | "half" | "half-30">().notNull(),
  groupPrices: jsonb().$type<GroupPrice[]>().notNull(),
  peakNote: boolean().notNull().default(true),
  image: text(),
  featured: integer(),
  status: tourStatus().notNull().default("draft"),
  updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
});

export const departure = pgTable("departure", {
  id: serial().primaryKey(),
  tourId: integer().notNull().references(() => tour.id, { onDelete: "cascade" }),
  date: date().notNull(),
  pricePaise: integer(),
  seatsTotal: integer(),
  open: boolean().notNull().default(true),
}, (t) => [uniqueIndex().on(t.tourId, t.date)]);

export const tourRedirect = pgTable("tour_redirect", {
  oldSlug: text().primaryKey(),
  tourId: integer().notNull().references(() => tour.id, { onDelete: "cascade" }),
});

export const offer = pgTable("offer", {
  id: serial().primaryKey(),
  slug: text().notNull().unique(),
  title: text().notNull(),
  summary: text().notNull(),
  startsOn: date(),
  endsOn: date(),
  tourSlugs: jsonb().$type<string[]>().notNull(),
  /** A gift that comes with a booking, such as "Trolley bag". Empty when there is none. */
  gift: text(),
  /** Only the first so many confirmed bookings get it. Empty means every booking. */
  giftPlaces: integer(),
  /** Gifts handed to people who are not on the Winners page. Everyone on that page is counted by itself. */
  giftGiven: integer().notNull().default(0),
  /** The smallest booking that gets it, for everyone in it together. */
  giftMinPaise: integer(),
  /** What the winners of a lucky draw get, and how many can win. Both empty when there is no draw. */
  drawPrize: text(),
  drawPlaces: integer(),
});

export const hotel = pgTable("hotel", {
  id: serial().primaryKey(),
  slug: text().notNull().unique(),
  name: text().notNull(),
  city: text().notNull(),
  area: text().notNull(),
  room: text().notNull(),
  stars: integer().notNull(),
  services: jsonb().$type<string[]>().notNull(),
  listPaise: integer().notNull(),
  salePaise: integer().notNull(),
  taxPaise: integer().notNull(),
  images: jsonb().$type<string[]>().notNull(),
});

export const galleryAlbum = pgTable("gallery_album", {
  id: serial().primaryKey(),
  slug: text().notNull().unique(),
  title: text().notNull(),
  images: jsonb().$type<string[]>().notNull(),
});

export const notice = pgTable("notice", {
  id: serial().primaryKey(),
  title: text().notNull(),
  body: text().notNull(),
  publishedOn: date().notNull(),
});

export const branch = pgTable("branch", {
  id: serial().primaryKey(),
  slug: text().notNull().unique(),
  name: text().notNull(),
  kind: text().$type<"head" | "corporate" | "branch" | "international">().notNull(),
  address: text().notNull(),
  phones: jsonb().$type<{ number: string; contact?: string }[]>().notNull(),
  sort: integer().notNull(),
});

export const testimonial = pgTable("testimonial", {
  id: serial().primaryKey(),
  text: text().notNull(),
  lang: text().notNull(),
  sort: integer().notNull(),
});

export const enquiry = pgTable("enquiry", {
  id: serial().primaryKey(),
  submissionId: uuid().notNull().unique(),
  name: text().notNull(),
  phone: text().notNull(),
  email: text(),
  message: text(),
  subject: text(),
  branch: text(),
  travellers: integer(),
  source: text().notNull(),
  /** Written by staff, never shown to the customer. */
  note: text(),
  ipHash: text().notNull(),
  status: enquiryStatus().notNull().default("new"),
  createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
}, (t) => [index().on(t.ipHash, t.createdAt)]);

/** Kinds of trip. Tours hold the slugs. */
export const category = pgTable("category", {
  slug: text().primaryKey(),
  name: text().notNull(),
  sort: integer().notNull().default(100),
});

// Login. Better Auth reads and writes these four; the column names are its own.
const stamps = { createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(), updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow() };
export const user = pgTable("user", {
  id: text().primaryKey(),
  name: text().notNull(),
  email: text().notNull().unique(),
  emailVerified: boolean().notNull().default(false),
  image: text(),
  role: text().notNull().default("customer"),
  banned: boolean().notNull().default(false),
  banReason: text(),
  banExpires: timestamp({ withTimezone: true }),
  /** With the country code and no plus sign. People log in with it. */
  phoneNumber: text().unique(),
  phoneNumberVerified: boolean().notNull().default(false),
  /** The web name of the branch a staff member works at. Not a foreign key: reloading the content empties the branch table, and would empty this one with it. */
  branch: text(),
  ...stamps,
});
export const session = pgTable("session", {
  id: text().primaryKey(),
  userId: text().notNull().references(() => user.id, { onDelete: "cascade" }),
  token: text().notNull().unique(),
  expiresAt: timestamp({ withTimezone: true }).notNull(),
  ipAddress: text(),
  userAgent: text(),
  impersonatedBy: text(),
  ...stamps,
}, (t) => [index().on(t.userId)]);
export const account = pgTable("account", {
  id: text().primaryKey(),
  userId: text().notNull().references(() => user.id, { onDelete: "cascade" }),
  accountId: text().notNull(),
  providerId: text().notNull(),
  accessToken: text(),
  refreshToken: text(),
  idToken: text(),
  accessTokenExpiresAt: timestamp({ withTimezone: true }),
  refreshTokenExpiresAt: timestamp({ withTimezone: true }),
  scope: text(),
  password: text(),
  ...stamps,
}, (t) => [index().on(t.userId)]);
export const verification = pgTable("verification", {
  id: text().primaryKey(),
  identifier: text().notNull(),
  value: text().notNull(),
  expiresAt: timestamp({ withTimezone: true }).notNull(),
  ...stamps,
}, (t) => [index().on(t.identifier)]);

/**
 * A traveller's request for places on a tour. Staff confirm it; nothing is paid online.
 * The tour's details are copied and not linked, so reloading the tours never removes a booking.
 */
export const booking = pgTable("booking", {
  id: serial().primaryKey(),
  submissionId: uuid().notNull().unique(),
  userId: text().references(() => user.id, { onDelete: "set null" }),
  tourId: integer().notNull(),
  tourSlug: text().notNull(),
  tourTitle: text().notNull(),
  days: integer().notNull(),
  departOn: date().notNull(),
  /** True for one of our open departures, false for a date the traveller asked for. */
  dateOpen: boolean().notNull(),
  travellers: integer().notNull(),
  /** Per person when booked. Empty when staff have to work it out. */
  pricePaise: integer(),
  name: text().notNull(),
  phone: text().notNull(),
  email: text(),
  branch: text(),
  message: text(),
  /** Written by staff, never shown to the customer. */
  note: text(),
  status: bookingStatus().notNull().default("requested"),
  createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
}, (t) => [index().on(t.userId), index().on(t.tourId, t.departOn), index().on(t.status, t.createdAt)]);

/**
 * Someone who won an offer's gift, or its lucky draw. The name, tour and prize are copied, so the list stays right when the offer or the booking changes.
 * The offer is known by its web name, because reloading the content gives offers new numbers.
 */
export const winner = pgTable("winner", {
  id: serial().primaryKey(),
  offerSlug: text().notNull(),
  offerTitle: text().notNull(),
  kind: text().$type<"gift" | "draw">().notNull(),
  prize: text().notNull(),
  /** Empty for someone who booked at a branch and was added by hand. */
  bookingId: integer(),
  name: text().notNull(),
  phone: text().notNull(),
  branch: text(),
  tourTitle: text(),
  /** When it was handed over, and by whom. */
  givenAt: timestamp({ withTimezone: true }),
  givenBy: text(),
  createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
}, (t) => [uniqueIndex().on(t.kind, t.offerSlug, t.bookingId), index().on(t.bookingId), index().on(t.givenAt)]);

/** Who looks after a trip: one tour leaving on one day. No link to the tour table, because reloading the content empties it. */
export const tripStaff = pgTable("trip_staff", {
  tourId: integer().notNull(),
  start: date().notNull(),
  userId: text().notNull().references(() => user.id, { onDelete: "cascade" }),
}, (t) => [primaryKey({ columns: [t.tourId, t.start] }), index().on(t.userId)]);

/** Failed sign-ins, for the attempt limit. */
export const loginAttempt = pgTable("login_attempt", {
  id: serial().primaryKey(),
  email: text().notNull(),
  ipHash: text().notNull(),
  createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
}, (t) => [index().on(t.createdAt)]);

export type Changes = Record<string, [before: unknown, after: unknown]>;
/** Who changed what. Names are copied, so the log still reads well after an account changes. */
export const audit = pgTable("audit", {
  id: serial().primaryKey(),
  userId: text().notNull(),
  userName: text().notNull(),
  area: text().notNull(),
  summary: text().notNull(),
  link: text(),
  changes: jsonb().$type<Changes>(),
  createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
}, (t) => [index().on(t.createdAt)]);
