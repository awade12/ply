ALTER TABLE "team" ADD COLUMN "roadmap_name" text;--> statement-breakpoint
ALTER TABLE "team" ADD CONSTRAINT "team_roadmapName_unique" UNIQUE("roadmap_name");--> statement-breakpoint
WITH "named" AS (
	SELECT "id", nullif(trim(both '-' from left(regexp_replace(lower("name"), '[^a-z0-9]+', '-', 'g'), 34)), '') AS "link", "created_at"
	FROM "team" WHERE "is_roadmap_public"
), "first" AS (
	SELECT DISTINCT ON ("link") "id", "link" FROM "named" WHERE "link" IS NOT NULL ORDER BY "link", "created_at", "id"
)
UPDATE "team" SET "roadmap_name" = "first"."link" FROM "first" WHERE "team"."id" = "first"."id";
