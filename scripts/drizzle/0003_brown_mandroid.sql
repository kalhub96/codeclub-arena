CREATE TYPE "public"."event_status" AS ENUM('open', 'live', 'ended');--> statement-breakpoint
CREATE TABLE "event_players" (
	"id" serial PRIMARY KEY NOT NULL,
	"event_id" integer NOT NULL,
	"student_id" integer NOT NULL,
	"track_id" integer NOT NULL,
	"target_id" integer,
	"stage" integer DEFAULT 0 NOT NULL,
	"puzzles" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"awaiting_until" timestamp with time zone,
	"last_try_at" timestamp with time zone,
	"finished_at" timestamp with time zone,
	"joined_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "events" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"status" "event_status" DEFAULT 'open' NOT NULL,
	"meet_note" text DEFAULT '' NOT NULL,
	"created_by" bigint NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"started_at" timestamp with time zone
);
--> statement-breakpoint
ALTER TABLE "event_players" ADD CONSTRAINT "event_players_event_id_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "event_players" ADD CONSTRAINT "event_players_student_id_students_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."students"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "event_players" ADD CONSTRAINT "event_players_track_id_tracks_id_fk" FOREIGN KEY ("track_id") REFERENCES "public"."tracks"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "event_players" ADD CONSTRAINT "event_players_target_id_students_id_fk" FOREIGN KEY ("target_id") REFERENCES "public"."students"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "event_player_uq" ON "event_players" USING btree ("event_id","student_id");--> statement-breakpoint
CREATE INDEX "event_player_target_idx" ON "event_players" USING btree ("target_id");