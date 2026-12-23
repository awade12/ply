ALTER TABLE "document" ADD COLUMN "parent_id" uuid;--> statement-breakpoint
ALTER TABLE "document" ADD COLUMN "position" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "document" ADD COLUMN "icon" text;--> statement-breakpoint
ALTER TABLE "document" ADD COLUMN "has_cover" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "document" ADD COLUMN "cover_image_id" uuid;--> statement-breakpoint
ALTER TABLE "document" ADD CONSTRAINT "document_parent_id_document_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."document"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "document" ADD CONSTRAINT "document_cover_image_id_image_id_fk" FOREIGN KEY ("cover_image_id") REFERENCES "public"."image"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "document_parent_id_index" ON "document" USING btree ("parent_id");--> statement-breakpoint
UPDATE "document" SET "position" = "placed"."place" - 1, "icon" = ("placed"."icons")[(("placed"."place" - 1) % 24) + 1] FROM (SELECT "id", row_number() OVER (PARTITION BY "organization_id" ORDER BY "is_pinned" DESC, "updated_at" DESC, "id")::int AS "place", ARRAY['flag','house','people','pencil','cup','book','star','coin','flower','bulb','leaf','wave','moon','heart','mountain','bolt','key','chat','box','gem','ring','chart','cloud','rocket'] AS "icons" FROM "document" WHERE "project_id" IS NULL AND "deleted_at" IS NULL) AS "placed" WHERE "placed"."id" = "document"."id";
