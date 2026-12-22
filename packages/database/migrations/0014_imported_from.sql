ALTER TABLE "issue" ADD COLUMN "imported_from" text;--> statement-breakpoint
CREATE INDEX "issue_team_id_imported_from_index" ON "issue" USING btree ("team_id","imported_from");