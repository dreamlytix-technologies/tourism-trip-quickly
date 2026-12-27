CREATE TABLE "trip_staff" (
	"tour_id" integer NOT NULL,
	"start" date NOT NULL,
	"user_id" text NOT NULL,
	CONSTRAINT "trip_staff_tour_id_start_pk" PRIMARY KEY("tour_id","start")
);
--> statement-breakpoint
ALTER TABLE "trip_staff" ADD CONSTRAINT "trip_staff_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "trip_staff_user_id_index" ON "trip_staff" USING btree ("user_id");