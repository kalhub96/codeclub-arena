ALTER TABLE "students" ADD COLUMN "verified_at" timestamp with time zone;
--> statement-breakpoint
UPDATE "students" SET "badge" = 'Gold' WHERE "badge" IN ('Platinum','Diamond','Adamantium');
