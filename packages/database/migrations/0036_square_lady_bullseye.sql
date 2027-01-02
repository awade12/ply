ALTER TABLE "push_device" ALTER COLUMN "public_key" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "push_device" ALTER COLUMN "secret" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "push_device" ADD COLUMN "session_id" text;--> statement-breakpoint
ALTER TABLE "push_device" ADD CONSTRAINT "push_device_session_id_session_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."session"("id") ON DELETE cascade ON UPDATE no action;