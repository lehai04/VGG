ALTER TABLE "managed_events"
  ADD COLUMN "is_open" BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN "visibility" VARCHAR(10) NOT NULL DEFAULT 'PUBLIC';
ALTER TABLE "managed_events" ADD CONSTRAINT "managed_events_visibility_check" CHECK ("visibility" IN ('PUBLIC', 'PRIVATE'));
