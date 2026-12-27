CREATE TYPE "public"."booking_status" AS ENUM('requested', 'confirmed', 'cancelled');--> statement-breakpoint
CREATE TABLE "booking" (
	"id" serial PRIMARY KEY NOT NULL,
	"submission_id" uuid NOT NULL,
	"user_id" text,
	"tour_id" integer NOT NULL,
	"tour_slug" text NOT NULL,
	"tour_title" text NOT NULL,
	"days" integer NOT NULL,
	"depart_on" date NOT NULL,
	"date_open" boolean NOT NULL,
	"travellers" integer NOT NULL,
	"price_paise" integer,
	"name" text NOT NULL,
	"phone" text NOT NULL,
	"email" text NOT NULL,
	"branch" text,
	"message" text,
	"note" text,
	"status" "booking_status" DEFAULT 'requested' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "booking_submissionId_unique" UNIQUE("submission_id")
);
--> statement-breakpoint
ALTER TABLE "booking" ADD CONSTRAINT "booking_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "booking_user_id_index" ON "booking" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "booking_tour_id_depart_on_index" ON "booking" USING btree ("tour_id","depart_on");--> statement-breakpoint
CREATE INDEX "booking_status_created_at_index" ON "booking" USING btree ("status","created_at");