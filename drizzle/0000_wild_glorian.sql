CREATE TYPE "public"."enquiry_status" AS ENUM('new', 'contacted', 'closed');--> statement-breakpoint
CREATE TYPE "public"."region" AS ENUM('national', 'international');--> statement-breakpoint
CREATE TYPE "public"."tour_status" AS ENUM('draft', 'published', 'archived');--> statement-breakpoint
CREATE TYPE "public"."travel_mode" AS ENUM('train', 'flight', 'join');--> statement-breakpoint
CREATE TABLE "branch" (
	"id" serial PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"kind" text NOT NULL,
	"address" text NOT NULL,
	"phones" jsonb NOT NULL,
	"sort" integer NOT NULL,
	CONSTRAINT "branch_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "departure" (
	"id" serial PRIMARY KEY NOT NULL,
	"tour_id" integer NOT NULL,
	"date" date NOT NULL,
	"price_paise" integer,
	"seats_total" integer,
	"open" boolean DEFAULT true NOT NULL
);
--> statement-breakpoint
CREATE TABLE "enquiry" (
	"id" serial PRIMARY KEY NOT NULL,
	"submission_id" uuid NOT NULL,
	"name" text NOT NULL,
	"phone" text NOT NULL,
	"email" text,
	"message" text,
	"subject" text,
	"branch" text,
	"travellers" integer,
	"source" text NOT NULL,
	"ip_hash" text NOT NULL,
	"status" "enquiry_status" DEFAULT 'new' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "enquiry_submissionId_unique" UNIQUE("submission_id")
);
--> statement-breakpoint
CREATE TABLE "gallery_album" (
	"id" serial PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"title" text NOT NULL,
	"images" jsonb NOT NULL,
	CONSTRAINT "gallery_album_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "hotel" (
	"id" serial PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"city" text NOT NULL,
	"area" text NOT NULL,
	"room" text NOT NULL,
	"stars" integer NOT NULL,
	"services" jsonb NOT NULL,
	"list_paise" integer NOT NULL,
	"sale_paise" integer NOT NULL,
	"tax_paise" integer NOT NULL,
	"images" jsonb NOT NULL,
	CONSTRAINT "hotel_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "notice" (
	"id" serial PRIMARY KEY NOT NULL,
	"title" text NOT NULL,
	"body" text NOT NULL,
	"published_on" date NOT NULL
);
--> statement-breakpoint
CREATE TABLE "offer" (
	"id" serial PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"title" text NOT NULL,
	"summary" text NOT NULL,
	"starts_on" date,
	"ends_on" date,
	"tour_slugs" jsonb NOT NULL,
	CONSTRAINT "offer_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "testimonial" (
	"id" serial PRIMARY KEY NOT NULL,
	"text" text NOT NULL,
	"lang" text NOT NULL,
	"sort" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "tour" (
	"id" serial PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"title" text NOT NULL,
	"region" "region" NOT NULL,
	"mode" "travel_mode" NOT NULL,
	"days" integer NOT NULL,
	"nights" integer NOT NULL,
	"hub" text NOT NULL,
	"stops" jsonb NOT NULL,
	"itinerary" jsonb NOT NULL,
	"included" jsonb NOT NULL,
	"excluded" jsonb NOT NULL,
	"categories" jsonb NOT NULL,
	"list_paise" integer NOT NULL,
	"sale_paise" integer NOT NULL,
	"terms" text NOT NULL,
	"group_prices" jsonb NOT NULL,
	"peak_note" boolean DEFAULT true NOT NULL,
	"image" text,
	"featured" integer,
	"status" "tour_status" DEFAULT 'draft' NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "tour_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "tour_redirect" (
	"old_slug" text PRIMARY KEY NOT NULL,
	"tour_id" integer NOT NULL
);
--> statement-breakpoint
ALTER TABLE "departure" ADD CONSTRAINT "departure_tour_id_tour_id_fk" FOREIGN KEY ("tour_id") REFERENCES "public"."tour"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tour_redirect" ADD CONSTRAINT "tour_redirect_tour_id_tour_id_fk" FOREIGN KEY ("tour_id") REFERENCES "public"."tour"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "departure_tour_id_date_index" ON "departure" USING btree ("tour_id","date");--> statement-breakpoint
CREATE INDEX "enquiry_ip_hash_created_at_index" ON "enquiry" USING btree ("ip_hash","created_at");