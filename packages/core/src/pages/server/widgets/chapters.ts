import { prisma } from "@rainbound/db";
import { ContentType, ReleaseStatus } from "@rainbound/db/enums";

import { visibleBooks } from "../../../books/privacy";
import { spineBookInclude, toSpineBook } from "../../../books/spine";
import type { WidgetDataProps } from "../../../widgets/types";

const MAX_BOOKS = 40;

/* "Capítulos novos": obras por capítulo com lançamentos que a pessoa não leu, e os próximos. */
export async function loadNewChaptersData({ variant, owner, isOwner }: WidgetDataProps) {
  const books = await prisma.book.findMany({
    where: {
      userId: owner.id,
      ...visibleBooks(isOwner),
      byChapters: true,
      seriesId: null,
      type: { in: [ContentType.MANGA, ContentType.WEBTOON] },
    },
    orderBy: { updatedAt: "desc" },
    take: MAX_BOOKS,
    include: spineBookInclude,
  });

  const behind = books
    .map((book) => ({ book: toSpineBook(book) }))
    .filter(({ book }) => book.newChapters > 0)
    .sort((a, b) => b.book.newChapters - a.book.newChapters)
    .slice(0, variant === "wide" ? 12 : 5);

  const today = new Date().getUTCDay();
  const upcoming = books
    .filter((book) => book.releaseStatus === ReleaseStatus.ONGOING && book.releaseWeekday !== null)
    .filter((book) => toSpineBook(book).newChapters === 0)
    .map((book) => ({
      book: { id: book.id, title: book.title, releaseWeekday: book.releaseWeekday as number },
      inDays: ((book.releaseWeekday as number) - today + 7) % 7 || 7,
    }))
    .sort((a, b) => a.inDays - b.inDays)
    .slice(0, 3);

  const total = behind.reduce((sum, { book }) => sum + book.newChapters, 0);

  return { hasBooks: books.length > 0, behind, upcoming, total };
}
