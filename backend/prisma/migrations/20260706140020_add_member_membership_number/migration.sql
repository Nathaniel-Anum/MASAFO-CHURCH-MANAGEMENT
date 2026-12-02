-- Adds a server-generated number for newly created members.
ALTER TABLE "Member" ADD COLUMN "membershipNumber" TEXT;

CREATE UNIQUE INDEX "Member_membershipNumber_key" ON "Member"("membershipNumber");
