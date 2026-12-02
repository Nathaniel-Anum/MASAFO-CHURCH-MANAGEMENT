-- AlterTable
ALTER TABLE "Member" ADD COLUMN     "educationalLevel" TEXT,
ADD COLUMN     "hometown" TEXT,
ADD COLUMN     "ministry" TEXT,
ADD COLUMN     "nationality" TEXT,
ADD COLUMN     "otherNames" TEXT,
ADD COLUMN     "placeOfWork" TEXT,
ADD COLUMN     "tribe" TEXT;

-- AlterTable
ALTER TABLE "MemberGroup" ADD COLUMN     "type" TEXT NOT NULL DEFAULT 'GROUP';

-- CreateTable
CREATE TABLE "MemberPhone" (
    "id" TEXT NOT NULL,
    "memberId" TEXT NOT NULL,
    "number" TEXT NOT NULL,
    "label" TEXT,

    CONSTRAINT "MemberPhone_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MemberRelative" (
    "id" TEXT NOT NULL,
    "memberId" TEXT NOT NULL,
    "relativeMemberId" TEXT NOT NULL,
    "relationship" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MemberRelative_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "MemberPhone_memberId_idx" ON "MemberPhone"("memberId");

-- CreateIndex
CREATE UNIQUE INDEX "MemberPhone_memberId_number_key" ON "MemberPhone"("memberId", "number");

-- CreateIndex
CREATE INDEX "MemberRelative_relativeMemberId_idx" ON "MemberRelative"("relativeMemberId");

-- CreateIndex
CREATE UNIQUE INDEX "MemberRelative_memberId_relativeMemberId_key" ON "MemberRelative"("memberId", "relativeMemberId");

-- AddForeignKey
ALTER TABLE "MemberPhone" ADD CONSTRAINT "MemberPhone_memberId_fkey" FOREIGN KEY ("memberId") REFERENCES "Member"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MemberRelative" ADD CONSTRAINT "MemberRelative_memberId_fkey" FOREIGN KEY ("memberId") REFERENCES "Member"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MemberRelative" ADD CONSTRAINT "MemberRelative_relativeMemberId_fkey" FOREIGN KEY ("relativeMemberId") REFERENCES "Member"("id") ON DELETE CASCADE ON UPDATE CASCADE;
