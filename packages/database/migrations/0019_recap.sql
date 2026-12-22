CREATE TABLE "week_summary" (
	"team_id" uuid NOT NULL,
	"week" date NOT NULL,
	"text" text NOT NULL,
	"actor_id" text,
	"through" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "week_summary_team_id_week_pk" PRIMARY KEY("team_id","week")
);
--> statement-breakpoint
ALTER TABLE "team" ADD COLUMN "has_recap" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "week_summary" ADD CONSTRAINT "week_summary_team_id_team_id_fk" FOREIGN KEY ("team_id") REFERENCES "public"."team"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "week_summary" ADD CONSTRAINT "week_summary_actor_id_user_id_fk" FOREIGN KEY ("actor_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;