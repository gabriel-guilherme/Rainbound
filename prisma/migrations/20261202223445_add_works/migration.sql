-- AlterTable
ALTER TABLE "Book" ADD COLUMN     "workId" INTEGER;

-- AlterTable
ALTER TABLE "Series" ADD COLUMN     "workSeriesId" INTEGER;

-- CreateTable
CREATE TABLE "Work" (
    "id" SERIAL NOT NULL,
    "title" TEXT NOT NULL,
    "creator" TEXT,
    "type" "ContentType" NOT NULL,
    "coverUrl" TEXT,
    "sourceKey" TEXT,
    "matchKey" TEXT NOT NULL,
    "seriesId" INTEGER,
    "volumeNumber" DOUBLE PRECISION,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Work_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WorkSeries" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "creator" TEXT,
    "type" "ContentType" NOT NULL,
    "totalVolumes" INTEGER,
    "coverUrl" TEXT,
    "sourceKey" TEXT,
    "matchKey" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "WorkSeries_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Work_sourceKey_key" ON "Work"("sourceKey");

-- CreateIndex
CREATE INDEX "Work_matchKey_idx" ON "Work"("matchKey");

-- CreateIndex
CREATE INDEX "Work_type_idx" ON "Work"("type");

-- CreateIndex
CREATE UNIQUE INDEX "Work_seriesId_volumeNumber_key" ON "Work"("seriesId", "volumeNumber");

-- CreateIndex
CREATE UNIQUE INDEX "WorkSeries_sourceKey_key" ON "WorkSeries"("sourceKey");

-- CreateIndex
CREATE INDEX "WorkSeries_matchKey_idx" ON "WorkSeries"("matchKey");

-- CreateIndex
CREATE INDEX "WorkSeries_type_idx" ON "WorkSeries"("type");

-- CreateIndex
CREATE INDEX "Book_workId_idx" ON "Book"("workId");

-- CreateIndex
CREATE INDEX "Series_workSeriesId_idx" ON "Series"("workSeriesId");

-- AddForeignKey
ALTER TABLE "Book" ADD CONSTRAINT "Book_workId_fkey" FOREIGN KEY ("workId") REFERENCES "Work"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Series" ADD CONSTRAINT "Series_workSeriesId_fkey" FOREIGN KEY ("workSeriesId") REFERENCES "WorkSeries"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Work" ADD CONSTRAINT "Work_seriesId_fkey" FOREIGN KEY ("seriesId") REFERENCES "WorkSeries"("id") ON DELETE SET NULL ON UPDATE CASCADE;

