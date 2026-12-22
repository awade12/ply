ALTER TABLE "image" DROP CONSTRAINT "image_one_place";--> statement-breakpoint
ALTER TABLE "image" ADD COLUMN "organization_id" text;--> statement-breakpoint
ALTER TABLE "image" ADD CONSTRAINT "image_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "image" ADD CONSTRAINT "image_organizationId_unique" UNIQUE("organization_id");--> statement-breakpoint
ALTER TABLE "image" ADD CONSTRAINT "image_one_place" CHECK (num_nonnulls("image"."project_id", "image"."team_id", "image"."organization_id") = 1);