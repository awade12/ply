CREATE TABLE "issue_wait" (
	"issue_id" uuid NOT NULL,
	"waits_on_id" uuid NOT NULL,
	CONSTRAINT "issue_wait_issue_id_waits_on_id_pk" PRIMARY KEY("issue_id","waits_on_id")
);
--> statement-breakpoint
ALTER TABLE "issue_wait" ADD CONSTRAINT "issue_wait_issue_id_issue_id_fk" FOREIGN KEY ("issue_id") REFERENCES "public"."issue"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "issue_wait" ADD CONSTRAINT "issue_wait_waits_on_id_issue_id_fk" FOREIGN KEY ("waits_on_id") REFERENCES "public"."issue"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "issue_wait_waits_on_id_index" ON "issue_wait" USING btree ("waits_on_id");