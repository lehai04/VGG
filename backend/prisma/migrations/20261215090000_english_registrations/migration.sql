CREATE TABLE "english_registrations" (
  "id" TEXT NOT NULL,
  "request_id" UUID NOT NULL,
  "payload_hash" VARCHAR(64) NOT NULL,
  "full_name" TEXT NOT NULL,
  "citizen_id" TEXT NOT NULL,
  "phone" TEXT NOT NULL,
  "email" TEXT NOT NULL,
  "kind" VARCHAR(10) NOT NULL,
  "amount" INTEGER NOT NULL,
  "reference" TEXT NOT NULL,
  "details" JSONB NOT NULL,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "english_registrations_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "english_registrations_request_id_key" ON "english_registrations"("request_id");
CREATE INDEX "english_registrations_created_at_idx" ON "english_registrations"("created_at");
CREATE TABLE "english_attachments" (
  "id" TEXT NOT NULL,
  "registration_id" TEXT NOT NULL,
  "field" TEXT NOT NULL,
  "filename" TEXT NOT NULL,
  "media_type" TEXT NOT NULL,
  "bytes" BYTEA NOT NULL,
  CONSTRAINT "english_attachments_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "english_attachments_registration_id_fkey" FOREIGN KEY ("registration_id") REFERENCES "english_registrations"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "english_attachments_registration_id_field_key" ON "english_attachments"("registration_id", "field");
