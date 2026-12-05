import { AccountStatus, type ContentType, type FileFormat, type ReadingStatus } from "@/generated/prisma/enums";
import { getReadPages, type ReadPages } from "@/lib/reading/pages";
import { prisma } from "@/lib/services/prisma";

/*
 * O que a janela rápida de um livro mostra (clicar num livro dos widgets).
 * Para quem visita o perfil, sem notas nem prateleiras.
 */
export type BookQuickViewData = {
  id: number;
  isOwner: boolean;
  title: string;
  creator: string | null;
  description: string | null;
  type: ContentType;
  format: FileFormat | null;
  status: ReadingStatus;
  coverUrl: string | null;
  hasFile: boolean;
  readUrl: string | null;
  pageCount: number | null;
  rating: number | null;
  notes: { id: number; text: string; location: string | null }[];
  percentage: number;
  readPages: ReadPages | null;
  startedAt: Date | null;
  finishedAt: Date | null;
  createdAt: Date;
  shelves: { id: number; name: string; color: string }[];
};

/*
 * Livros da pessoa ou de um perfil público (onde os widgets aparecem para
 * os outros); fora isso, devolve null.
 */
export async function getBookQuickViewData(
  viewerId: string,
  bookId: number,
): Promise<BookQuickViewData | null> {
  const book = await prisma.book.findFirst({
    where: { id: bookId },
    include: {
      user: { select: { status: true, isProfilePublic: true } },
      progress: true,
      notes: {
        select: { id: true, text: true, location: true },
        orderBy: { createdAt: "desc" },
        take: 3,
      },
      shelves: {
        select: { shelf: { select: { id: true, name: true, color: true } } },
        orderBy: { shelf: { position: "asc" } },
      },
    },
  });

  if (!book) return null;

  const isOwner = book.userId === viewerId;
  const isVisible =
    isOwner ||
    (!book.isPrivate &&
      book.user?.status === AccountStatus.APPROVED &&
      book.user.isProfilePublic);

  if (!isVisible) return null;

  return {
    id: book.id,
    isOwner,
    title: book.title,
    creator: book.creator,
    description: book.description,
    type: book.type,
    format: book.format,
    status: book.status,
    coverUrl: book.coverUrl,
    hasFile: Boolean(book.filePath),
    readUrl: isOwner && !book.filePath ? book.readUrl : null,
    pageCount: book.pageCount,
    rating: book.rating,
    notes: isOwner ? book.notes : [],
    percentage: book.status === "READ" ? 100 : (book.progress?.percentage ?? 0),
    readPages: getReadPages(book.progress),
    startedAt: book.startedAt,
    finishedAt: book.finishedAt,
    createdAt: book.createdAt,
    shelves: isOwner ? book.shelves.map(({ shelf }) => shelf) : [],
  };
}
