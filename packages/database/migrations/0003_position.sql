ALTER TABLE "issue" ADD COLUMN "position" double precision DEFAULT 0 NOT NULL;--> statement-breakpoint
UPDATE "issue" SET "position" = -"number";