ALTER TABLE "issue" ADD COLUMN "deleted_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "issue" ADD COLUMN "deleter_id" text;--> statement-breakpoint
ALTER TABLE "project" ADD COLUMN "deleted_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "project" ADD COLUMN "deleter_id" text;--> statement-breakpoint
ALTER TABLE "issue" ADD CONSTRAINT "issue_deleter_id_user_id_fk" FOREIGN KEY ("deleter_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project" ADD CONSTRAINT "project_deleter_id_user_id_fk" FOREIGN KEY ("deleter_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;