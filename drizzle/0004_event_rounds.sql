ALTER TABLE "event_players" ADD COLUMN "met" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
UPDATE "event_players" SET "met" = jsonb_build_array(jsonb_build_object('targetId', "target_id", 'at', "finished_at")) WHERE "finished_at" IS NOT NULL AND "target_id" IS NOT NULL;
