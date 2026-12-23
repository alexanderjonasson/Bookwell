-- CreateTable
CREATE TABLE "CancelledTime" (
    "id" SERIAL NOT NULL,
    "userId" TEXT NOT NULL,
    "serviceName" TEXT NOT NULL,
    "startsAt" TIMESTAMP(3) NOT NULL,
    "endsAt" TIMESTAMP(3) NOT NULL,
    "message" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CancelledTime_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "CancelledTime_userId_idx" ON "CancelledTime"("userId");

-- AddForeignKey
ALTER TABLE "CancelledTime" ADD CONSTRAINT "CancelledTime_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
