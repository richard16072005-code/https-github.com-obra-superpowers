-- AlterTable
ALTER TABLE "CostEntry" ADD COLUMN "billFileName" TEXT;
ALTER TABLE "CostEntry" ADD COLUMN "billFilePath" TEXT;
ALTER TABLE "CostEntry" ADD COLUMN "dueDate" DATETIME;
ALTER TABLE "CostEntry" ADD COLUMN "paidDate" DATETIME;

-- CreateIndex
CREATE INDEX "CostEntry_paidDate_idx" ON "CostEntry"("paidDate");
