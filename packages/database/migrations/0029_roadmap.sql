ALTER TABLE "issue" ADD COLUMN "is_on_roadmap" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "issue" ADD COLUMN "roadmap_title" text;--> statement-breakpoint
ALTER TABLE "issue" ADD COLUMN "roadmap_text" text;--> statement-breakpoint
ALTER TABLE "team" ADD COLUMN "has_roadmap" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "team" ADD COLUMN "is_roadmap_public" boolean DEFAULT false NOT NULL;