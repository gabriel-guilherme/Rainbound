import { Suspense } from "react";

import AccessPing from "@/components/legal/AccessPing";
import Reader from "@/components/reader/Reader";
import TutorialHost from "@/components/tutorial/TutorialHost";
import { notFound } from "next/navigation";

import type { getReaderView } from "@rainbound/core/pages/server/reader";

import { apiPageData } from "@/lib/api/server";
import { requireApprovedUser } from "@/lib/auth/session";
import { parseBookId } from "@rainbound/core/books/ids";

export default async function Read({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireApprovedUser();
  const id = parseBookId((await params).id);

  if (id === null) {
    notFound();
  }

  /* Livro de outra pessoa ou sem arquivo (lido fora do site) responde 404. */
  const { book, url, streak, preferences, nextVolume } = await apiPageData<
    Awaited<ReturnType<typeof getReaderView>>
  >(`/v1/books/${id}/reader`);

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
