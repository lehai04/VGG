CREATE TABLE "event_registrations" (
  "id" TEXT NOT NULL,
  "request_id" UUID NOT NULL,
  "payload_hash" VARCHAR(64) NOT NULL,
  "event_id" VARCHAR(120) NOT NULL,
  "full_name" VARCHAR(120) NOT NULL,
  "email" VARCHAR(254) NOT NULL,
  "phone" VARCHAR(30) NOT NULL,
  "is_vlu_alumnus" BOOLEAN NOT NULL,
  "programme" VARCHAR(190) NOT NULL,
  "session_ids" TEXT[] NOT NULL,
  "application_stage" VARCHAR(50),
  "question" VARCHAR(500),
  "consent_version" VARCHAR(120) NOT NULL,
  "consent_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "attribution" JSONB NOT NULL,
  "status" "ConsultationStatus" NOT NULL DEFAULT 'NEW',
  "notes" VARCHAR(3000) NOT NULL DEFAULT '',
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "event_registrations_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "event_registrations_request_id_key" ON "event_registrations"("request_id");
CREATE INDEX "event_registrations_event_id_status_created_at_idx" ON "event_registrations"("event_id", "status", "created_at");
