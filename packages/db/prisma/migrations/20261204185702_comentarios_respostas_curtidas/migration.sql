-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "NotificationType" ADD VALUE 'REPLY';
ALTER TYPE "NotificationType" ADD VALUE 'COMMENT_LIKE';

-- AlterTable
ALTER TABLE "ActivityComment" ADD COLUMN     "parentId" INTEGER;

-- AlterTable
ALTER TABLE "Notification" ADD COLUMN     "commentId" INTEGER;

-- CreateTable
CREATE TABLE "ActivityCommentLike" (
    "commentId" INTEGER NOT NULL,
    "userId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ActivityCommentLike_pkey" PRIMARY KEY ("commentId","userId")
);

-- CreateIndex
CREATE INDEX "ActivityCommentLike_userId_idx" ON "ActivityCommentLike"("userId");

-- CreateIndex
CREATE INDEX "ActivityComment_parentId_createdAt_idx" ON "ActivityComment"("parentId", "createdAt");

-- AddForeignKey
ALTER TABLE "ActivityComment" ADD CONSTRAINT "ActivityComment_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "ActivityComment"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ActivityCommentLike" ADD CONSTRAINT "ActivityCommentLike_commentId_fkey" FOREIGN KEY ("commentId") REFERENCES "ActivityComment"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ActivityCommentLike" ADD CONSTRAINT "ActivityCommentLike_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Notification" ADD CONSTRAINT "Notification_commentId_fkey" FOREIGN KEY ("commentId") REFERENCES "ActivityComment"("id") ON DELETE CASCADE ON UPDATE CASCADE;
