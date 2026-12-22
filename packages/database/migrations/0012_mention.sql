CREATE TABLE "mention" (
	"comment_id" bigint NOT NULL,
	"user_id" text NOT NULL,
	"told_at" timestamp with time zone,
	"done_at" timestamp with time zone,
	CONSTRAINT "mention_comment_id_user_id_pk" PRIMARY KEY("comment_id","user_id")
);
--> statement-breakpoint
ALTER TABLE "mention" ADD CONSTRAINT "mention_comment_id_event_id_fk" FOREIGN KEY ("comment_id") REFERENCES "public"."event"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mention" ADD CONSTRAINT "mention_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "mention_user_id_index" ON "mention" USING btree ("user_id");