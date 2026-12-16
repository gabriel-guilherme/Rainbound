/*
  Warnings:

  - A unique constraint covering the columns `[seriesId,volumeNumber]` on the table `Book` will be added. If there are existing duplicate values, this will fail.

*/
-- DropIndex
DROP INDEX "Book_seriesId_volumeNumber_idx";

-- CreateIndex
CREATE UNIQUE INDEX "Book_seriesId_volumeNumber_key" ON "Book"("seriesId", "volumeNumber");
