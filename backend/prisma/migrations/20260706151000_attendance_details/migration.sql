-- Adds display and note fields for attendance sessions.
ALTER TABLE "AttendanceSession" ADD COLUMN "description" TEXT;
ALTER TABLE "AttendanceSession" ADD COLUMN "comments" TEXT;
