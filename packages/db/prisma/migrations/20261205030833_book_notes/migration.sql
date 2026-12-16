-- Várias notas por livro: Book.notes (um texto só) vira a primeira BookNote
-- de cada livro, e a coluna sai depois da cópia.

-- CreateTable
CREATE TABLE "BookNote" (
    "id" SERIAL NOT NULL,
    "bookId" INTEGER NOT NULL,
    "text" TEXT NOT NULL,
    "location" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BookNote_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "BookNote_bookId_createdAt_idx" ON "BookNote"("bookId", "createdAt");

-- AddForeignKey
ALTER TABLE "BookNote" ADD CONSTRAINT "BookNote_bookId_fkey" FOREIGN KEY ("bookId") REFERENCES "Book"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Copia as notas atuais (a data é a da última edição do livro)
INSERT INTO "BookNote" ("bookId", "text", "createdAt", "updatedAt")
SELECT "id", TRIM("notes"), "updatedAt", "updatedAt"
FROM "Book"
WHERE "notes" IS NOT NULL AND TRIM("notes") <> '';

-- AlterTable
ALTER TABLE "Book" DROP COLUMN "notes";
