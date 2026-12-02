-- Adds flexible contribution fields, receipt numbers, and pledge payment tracking.
ALTER TABLE "Contribution" ADD COLUMN "receiptNumber" TEXT;
ALTER TABLE "Contribution" ADD COLUMN "phone" TEXT;
ALTER TABLE "Contribution" ADD COLUMN "title" TEXT;
ALTER TABLE "Contribution" ADD COLUMN "description" TEXT;
ALTER TABLE "Contribution" ADD COLUMN "paidAmount" DECIMAL(12, 2);
ALTER TABLE "Contribution" ADD COLUMN "dueDate" TIMESTAMP(3);
ALTER TABLE "Contribution" ADD COLUMN "pledgeStatus" TEXT;

CREATE UNIQUE INDEX "Contribution_receiptNumber_key" ON "Contribution"("receiptNumber");
