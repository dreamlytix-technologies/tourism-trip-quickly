ALTER TABLE "offer" ADD COLUMN "gift" text;--> statement-breakpoint
ALTER TABLE "offer" ADD COLUMN "gift_places" integer;--> statement-breakpoint
ALTER TABLE "offer" ADD COLUMN "gift_given" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "offer" ADD COLUMN "gift_min_paise" integer;