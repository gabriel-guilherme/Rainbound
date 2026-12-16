-- AlterTable
ALTER TABLE "BookNote" ADD COLUMN     "featuredPosition" INTEGER;

-- CreateIndex
CREATE INDEX "BookNote_bookId_featuredPosition_idx" ON "BookNote"("bookId", "featuredPosition");
