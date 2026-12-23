CREATE TABLE "board_turn" (
	"document_id" uuid PRIMARY KEY NOT NULL,
	"holder_id" text NOT NULL,
	"ends_at" timestamp with time zone NOT NULL,
	"asker_id" text
);
--> statement-breakpoint
ALTER TABLE "document" ADD COLUMN "is_board" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "board_turn" ADD CONSTRAINT "board_turn_document_id_document_id_fk" FOREIGN KEY ("document_id") REFERENCES "public"."document"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "board_turn" ADD CONSTRAINT "board_turn_holder_id_user_id_fk" FOREIGN KEY ("holder_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "board_turn" ADD CONSTRAINT "board_turn_asker_id_user_id_fk" FOREIGN KEY ("asker_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;