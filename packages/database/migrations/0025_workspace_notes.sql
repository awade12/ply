ALTER TABLE "image" DROP CONSTRAINT "image_one_place";--> statement-breakpoint
ALTER TABLE "document" ALTER COLUMN "project_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "document" ADD COLUMN "organization_id" text;--> statement-breakpoint
UPDATE "document" SET "organization_id" = "project"."organization_id" FROM "project" WHERE "project"."id" = "document"."project_id";--> statement-breakpoint
ALTER TABLE "document" ALTER COLUMN "organization_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "image" ADD COLUMN "document_id" uuid;--> statement-breakpoint
ALTER TABLE "document" ADD CONSTRAINT "document_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "image" ADD CONSTRAINT "image_document_id_document_id_fk" FOREIGN KEY ("document_id") REFERENCES "public"."document"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "document_organization_id_index" ON "document" USING btree ("organization_id");--> statement-breakpoint
CREATE INDEX "image_document_id_index" ON "image" USING btree ("document_id");--> statement-breakpoint
ALTER TABLE "image" ADD CONSTRAINT "image_one_place" CHECK (num_nonnulls("image"."project_id", "image"."team_id", "image"."document_id", "image"."organization_id") = 1);