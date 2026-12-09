ALTER TABLE "task_steps" ADD COLUMN "position" double precision DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "task_steps" ALTER COLUMN "position" DROP DEFAULT;
