ALTER TABLE "notification_choice" ADD COLUMN "for_due_dates" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "notification_choice" ADD COLUMN "time_zone" text;--> statement-breakpoint
ALTER TABLE "notification_choice" ADD COLUMN "reminded_on" date;