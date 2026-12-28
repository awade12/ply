ALTER TABLE "project" ADD COLUMN "creator_id" text;--> statement-breakpoint
ALTER TABLE "invitation" ADD COLUMN "team_ids" uuid[];--> statement-breakpoint
ALTER TABLE "member" ADD COLUMN "team_ids" uuid[];--> statement-breakpoint
ALTER TABLE "project" ADD CONSTRAINT "project_creator_id_user_id_fk" FOREIGN KEY ("creator_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;