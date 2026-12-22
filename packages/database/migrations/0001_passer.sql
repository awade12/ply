ALTER TABLE "issue" ADD COLUMN "passer_id" text;--> statement-breakpoint
ALTER TABLE "issue" ADD CONSTRAINT "issue_passer_id_user_id_fk" FOREIGN KEY ("passer_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "issue_passer_id_index" ON "issue" USING btree ("passer_id");