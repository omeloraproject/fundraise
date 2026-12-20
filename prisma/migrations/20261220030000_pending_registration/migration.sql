CREATE TABLE "FundraisePendingRegistration" (
    "id" TEXT NOT NULL,
    "payload" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "completedAt" TIMESTAMP(3),
    "destination" TEXT,

    CONSTRAINT "FundraisePendingRegistration_pkey"
        PRIMARY KEY ("id")
);

CREATE INDEX "FundraisePendingRegistration_expiresAt_idx"
ON "FundraisePendingRegistration"("expiresAt");
