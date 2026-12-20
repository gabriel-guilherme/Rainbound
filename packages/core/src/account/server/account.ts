import { pendingUploadPaths } from "../../books/server/pendingUploads";
import { cleanupStorage, deleteBookCover, deleteBookFile } from "../../books/server/upload";
import { prisma } from "@rainbound/db";

/*
 * Exclusão e exportação da conta (LGPD art. 18). O banco apaga tudo da
 * pessoa em cascata a partir do User; o armazenamento (arquivos no R2 e
 * capas enviadas ao Cloudinary) fica por conta destas funções.
 */

export type StoredFiles = { filePaths: string[]; coverIds: string[] };

/*
 * Arquivos da pessoa, lidos antes de apagar o usuário (depois somem do
 * banco): os dos livros e os envios que não viraram livro.
 */
export async function getStoredFiles(userId: string): Promise<StoredFiles> {
  const [books, pending] = await Promise.all([
    prisma.book.findMany({
      where: { userId },
      select: { filePath: true, coverPublicId: true },
    }),
    pendingUploadPaths(userId),
  ]);
  const bookPaths = books.flatMap((book) => (book.filePath ? [book.filePath] : []));

  return {
    filePaths: [...new Set([...bookPaths, ...pending])],
    coverIds: books.flatMap((book) => (book.coverPublicId ? [book.coverPublicId] : [])),
  };
}

export async function deleteStoredFiles({ filePaths, coverIds }: StoredFiles) {
  await cleanupStorage([...filePaths.map(deleteBookFile), ...coverIds.map(deleteBookCover)]);
}

/*
 * Tudo o que o Rainbound guarda sobre a pessoa, num JSON legível. Ficam de
 * fora os próprios arquivos dos livros (baixados pela página de cada um) e
 * dados internos (ids de armazenamento, hashes de senha).
 */
export async function buildAccountExport(userId: string) {
  const [user, books, shelves, series, readingDays, following, followers, comments, likes, sessions, accessLogs, reports] =
    await Promise.all([
      prisma.user.findUniqueOrThrow({
        where: { id: userId },
        select: {
          name: true,
          email: true,
          emailVerified: true,
          displayUsername: true,
          username: true,
          status: true,
          bio: true,
          avatarColor: true,
          avatarLetter: true,
          isProfilePublic: true,
          dailyGoalMinutes: true,
          timeZone: true,
          preferences: true,
          profileLayout: true,
          storageLimitMb: true,
          termsVersion: true,
          termsAcceptedAt: true,
          createdAt: true,
        },
      }),
      prisma.book.findMany({
        where: { userId },
        orderBy: { createdAt: "asc" },
        select: {
          id: true,
          title: true,
          creator: true,
          description: true,
          type: true,
          format: true,
          pageCount: true,
          status: true,
          rating: true,
          notes: { select: { text: true, location: true, createdAt: true, updatedAt: true }, orderBy: { createdAt: "asc" } },
          startedAt: true,
          finishedAt: true,
          isPrivate: true,
          coverUrl: true,
          spineColor: true,
          readUrl: true,
          fileSize: true,
          seriesId: true,
          volumeNumber: true,
          byChapters: true,
          releaseStatus: true,
          releaseWeekday: true,
          latestChapter: true,
          latestChapterAt: true,
          createdAt: true,
          updatedAt: true,
          progress: { select: { percentage: true, locator: true, currentPosition: true, totalPositions: true, updatedAt: true } },
          bookmarks: { select: { name: true, locator: true, percentage: true, createdAt: true } },
        },
      }),
      prisma.shelf.findMany({
        where: { userId },
        orderBy: { position: "asc" },
        select: { name: true, description: true, color: true, createdAt: true, books: { select: { bookId: true, addedAt: true } } },
      }),
      prisma.series.findMany({
        where: { userId },
        select: { id: true, name: true, creator: true, type: true, totalVolumes: true, spineColor: true },
      }),
      prisma.readingDay.findMany({
        where: { userId },
        orderBy: { date: "asc" },
        select: { date: true, seconds: true, goalMet: true },
      }),
      prisma.follow.findMany({
        where: { followerId: userId },
        select: { createdAt: true, followed: { select: { username: true } } },
      }),
      prisma.follow.findMany({
        where: { followedId: userId },
        select: { createdAt: true, follower: { select: { username: true } } },
      }),
      prisma.activityComment.findMany({
        where: { userId },
        orderBy: { createdAt: "asc" },
        select: { body: true, activityKey: true, createdAt: true, owner: { select: { username: true } } },
      }),
      prisma.activityLike.findMany({
        where: { userId },
        select: { activityKey: true, createdAt: true, owner: { select: { username: true } } },
      }),
      prisma.session.findMany({
        where: { userId },
        select: { createdAt: true, expiresAt: true, ipAddress: true, userAgent: true },
      }),
      prisma.accessLog.findMany({
        where: { userId },
        orderBy: { createdAt: "asc" },
        select: { createdAt: true, ipAddress: true, userAgent: true },
      }),
      prisma.report.findMany({
        where: { reporterId: userId },
        orderBy: { createdAt: "asc" },
        select: { kind: true, url: true, description: true, status: true, createdAt: true },
      }),
    ]);

  return {
    exportedAt: new Date().toISOString(),
    account: user,
    books: books.map(({ readUrl, fileSize, ...book }) => ({
      ...book,
      linkToRead: readUrl,
      hasFile: fileSize !== null,
    })),
    shelves,
    series,
    readingDays: readingDays.map((day) => ({ ...day, date: day.date.toISOString().slice(0, 10) })),
    following: following.map((item) => ({ username: item.followed.username, since: item.createdAt })),
    followers: followers.map((item) => ({ username: item.follower.username, since: item.createdAt })),
    comments: comments.map((item) => ({
      body: item.body,
      onActivityOf: item.owner.username,
      activityKey: item.activityKey,
      createdAt: item.createdAt,
    })),
    likes: likes.map((item) => ({ onActivityOf: item.owner.username, activityKey: item.activityKey, createdAt: item.createdAt })),
    activeSessions: sessions,
    accessLogs,
    reportsSent: reports,
  };
}
