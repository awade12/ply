CREATE TABLE "issue_repeat" (
	"issue_id" uuid PRIMARY KEY NOT NULL,
	"every" text NOT NULL,
	"starts_on" date NOT NULL,
	"next_on" date NOT NULL,
	"days_early" integer DEFAULT 0 NOT NULL,
	"time_zone" text NOT NULL,
	"appears_at" timestamp with time zone NOT NULL,
	"holder_id" text,
	"owner_id" text NOT NULL
);
--> statement-breakpoint
ALTER TABLE "issue_repeat" ADD CONSTRAINT "issue_repeat_issue_id_issue_id_fk" FOREIGN KEY ("issue_id") REFERENCES "public"."issue"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "issue_repeat" ADD CONSTRAINT "issue_repeat_holder_id_user_id_fk" FOREIGN KEY ("holder_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "issue_repeat" ADD CONSTRAINT "issue_repeat_owner_id_user_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "issue_repeat_appears_at_index" ON "issue_repeat" USING btree ("appears_at");--> statement-breakpoint
CREATE INDEX "issue_repeat_owner_id_index" ON "issue_repeat" USING btree ("owner_id");--> statement-breakpoint
CREATE INDEX "issue_repeat_holder_id_index" ON "issue_repeat" USING btree ("holder_id");