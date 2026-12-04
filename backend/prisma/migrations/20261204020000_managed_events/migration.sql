CREATE TABLE "managed_events" (
  "id" TEXT NOT NULL,
  "title" VARCHAR(250) NOT NULL,
  "en_title" VARCHAR(250) NOT NULL,
  "description" TEXT NOT NULL,
  "en_description" TEXT NOT NULL,
  "sessions" JSONB NOT NULL,
  "registration_enabled" BOOLEAN NOT NULL DEFAULT true,
  "fields" JSONB NOT NULL,
  "published_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "managed_events_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "managed_events_published_at_idx" ON "managed_events"("published_at");
CREATE TABLE "managed_event_submissions" (
  "id" TEXT NOT NULL,
  "request_id" UUID NOT NULL,
  "payload_hash" VARCHAR(64) NOT NULL,
  "event_id" TEXT NOT NULL,
  "session_ids" TEXT[] NOT NULL,
  "answers" JSONB NOT NULL,
  "locale" VARCHAR(5) NOT NULL,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "managed_event_submissions_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "managed_event_submissions_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "managed_events"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "managed_event_submissions_request_id_key" ON "managed_event_submissions"("request_id");
CREATE INDEX "managed_event_submissions_event_id_created_at_idx" ON "managed_event_submissions"("event_id", "created_at");
