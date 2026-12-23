-- CreateTable
CREATE TABLE "AccountCreation" (
    "id" SERIAL NOT NULL,
    "ip" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AccountCreation_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "AccountCreation_ip_createdAt_idx" ON "AccountCreation"("ip", "createdAt");
