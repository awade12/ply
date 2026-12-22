ALTER TABLE "image" ALTER COLUMN "project_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "image" ADD COLUMN "team_id" uuid;--> statement-breakpoint
ALTER TABLE "image" ADD CONSTRAINT "image_team_id_team_id_fk" FOREIGN KEY ("team_id") REFERENCES "public"."team"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "image_team_id_index" ON "image" USING btree ("team_id");--> statement-breakpoint
ALTER TABLE "image" ADD CONSTRAINT "image_one_place" CHECK (num_nonnulls("image"."project_id", "image"."team_id") = 1);