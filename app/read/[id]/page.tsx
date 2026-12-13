import { Suspense } from "react";

import AccessPing from "@/components/legal/AccessPing";
import Reader from "@/components/reader/Reader";
import TutorialHost from "@/components/tutorial/TutorialHost";
import { prisma } from "@/lib/services/prisma";
import { notFound } from "next/navigation";

import { bookmarkSelect } from "@/lib/reading/progress";
import { getUserPreferences } from "@/lib/preferences/server";
import { getStreakSummary, getTimeZone } from "@/lib/streak/server";
import { requireApprovedUser } from "@/lib/auth/session";
import { getBookFileUrl, parseBookId } from "@/lib/books/utils";
import { getNextVolume } from "@/lib/series/server";

export default async function Read({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id: userId } = await requireApprovedUser();
  const id = parseBookId((await params).id);

  if (id === null) {
    notFound();
  }

  /* Livro de outra pessoa responde 404, como se não existisse. */
  const book = await prisma.book.findFirst({
    where: {
      id,
      userId,
    },
    include: {
      progress: true,
      bookmarks: {
        select: bookmarkSelect,
        orderBy: [{ currentPosition: "asc" }, { id: "asc" }],
      },
    },
  });

  /* Sem arquivo (lido fora do site): não há o que abrir no leitor. */
  if (!book || !book.filePath || !book.format) {
    notFound();
  }

  const [url, streak, preferences, nextVolume] = await Promise.all([
    getBookFileUrl(book.filePath),
    getStreakSummary(userId, await getTimeZone()),
    getUserPreferences(userId),
    book.seriesId ? getNextVolume(userId, book.id) : null,
  ]);

  return (
    <div className="min-h-dvh w-full bg-darkest text-contrast">
      <Reader
        key={book.id}
        bookId={book.id}
        bookUrl={url}
        title={book.title}
        coverUrl={book.coverUrl}
        format={book.format}
        type={book.type}
        locator={book.progress?.locator}
        savedProgress={
          book.progress
            ? {
                currentPosition: book.progress.currentPosition,
                totalPositions: book.progress.totalPositions ?? 0,
                percentage: book.progress.percentage,
                locator: book.progress.locator ?? "",
              }
            : null
        }
        bookmarks={book.bookmarks}
        streak={streak}
        preferences={preferences.reader}
        nextVolume={nextVolume}
      />
      <AccessPing />
      <Suspense fallback={null}>
        <TutorialHost seen={preferences.seenTutorials} introSeen={preferences.tutorialIntroSeen} />
      </Suspense>
    </div>
  );
}
