CREATE TABLE "winner" (
	"id" serial PRIMARY KEY NOT NULL,
	"offer_slug" text NOT NULL,
	"offer_title" text NOT NULL,
	"kind" text NOT NULL,
	"prize" text NOT NULL,
	"booking_id" integer,
	"name" text NOT NULL,
	"phone" text NOT NULL,
	"branch" text,
	"tour_title" text,
	"given_at" timestamp with time zone,
	"given_by" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "offer" ADD COLUMN "draw_prize" text;--> statement-breakpoint
ALTER TABLE "offer" ADD COLUMN "draw_places" integer;--> statement-breakpoint
CREATE UNIQUE INDEX "winner_kind_offer_slug_booking_id_index" ON "winner" USING btree ("kind","offer_slug","booking_id");--> statement-breakpoint
CREATE INDEX "winner_booking_id_index" ON "winner" USING btree ("booking_id");--> statement-breakpoint
CREATE INDEX "winner_given_at_index" ON "winner" USING btree ("given_at");