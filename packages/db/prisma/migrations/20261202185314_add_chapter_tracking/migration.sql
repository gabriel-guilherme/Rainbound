-- CreateEnum
CREATE TYPE "ReleaseStatus" AS ENUM ('ONGOING', 'HIATUS', 'FINISHED');

-- AlterTable
ALTER TABLE "Book" ADD COLUMN     "byChapters" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "latestChapter" DOUBLE PRECISION,
ADD COLUMN     "latestChapterAt" TIMESTAMP(3),
ADD COLUMN     "releaseStatus" "ReleaseStatus",
ADD COLUMN     "releaseWeekday" INTEGER;
