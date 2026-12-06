CREATE TABLE "event_games" (
	"id" serial PRIMARY KEY NOT NULL,
	"title" text NOT NULL,
	"track_id" integer,
	"puzzles" jsonb NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"created_by" bigint NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "event_games" ADD CONSTRAINT "event_games_track_id_tracks_id_fk" FOREIGN KEY ("track_id") REFERENCES "public"."tracks"("id") ON DELETE no action ON UPDATE no action;