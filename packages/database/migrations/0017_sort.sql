CREATE TABLE "issue_suggestion" (
	"issue_id" uuid PRIMARY KEY NOT NULL,
	"actor_id" text,
	"through" text,
	"choice" jsonb NOT NULL,
	"reason" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "issue" ADD COLUMN "sorted_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "issue_suggestion" ADD CONSTRAINT "issue_suggestion_issue_id_issue_id_fk" FOREIGN KEY ("issue_id") REFERENCES "public"."issue"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "issue_suggestion" ADD CONSTRAINT "issue_suggestion_actor_id_user_id_fk" FOREIGN KEY ("actor_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;