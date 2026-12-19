import { prisma } from "@rainbound/db";
import { AccountStatus, ReportKind, ReportStatus } from "@rainbound/db/enums";

import { runInBackground } from "../../common/server/runtime";
import { countPendingReports, countStrikes, markBugsSeen } from "../../reports/server/reports";
import { listReadingDays } from "../../streak/server/admin";
import { addDays, todayIn } from "../../streak/rules";
import { getStreakSummary } from "../../streak/server/streak";

/* Leituras das abas do admin (/admin). Só o admin chega aqui (a API confere). */

const userSelect = {
  id: true,
  username: true,
  displayUsername: true,
  email: true,
  emailVerified: true,
  status: true,
  createdAt: true,
  reviewedAt: true,
  storageLimitMb: true,
} as const;

/* Números nas abas: pedidos esperando e denúncias abertas (com bugs não vistos). */
export async function getAdminBadges() {
  const [pendingCount, openReports] = await Promise.all([
    prisma.user.count({ where: { status: AccountStatus.PENDING } }),
    countPendingReports(),
  ]);

  return { pendingCount, openReports };
}

/* Aba "Pedidos": esperando e os 20 últimos decididos. */
export async function getAdminRequests(adminId: string) {
  const [pending, reviewed] = await Promise.all([
    prisma.user.findMany({ where: { status: AccountStatus.PENDING }, orderBy: { createdAt: "asc" }, select: userSelect }),
    prisma.user.findMany({
      where: { status: { not: AccountStatus.PENDING }, id: { not: adminId } },
      orderBy: { reviewedAt: "desc" },
      take: 20,
      select: userSelect,
    }),
  ]);

  return { pending, reviewed };
}

/* Aba "Usuários e espaço": contas aprovadas e livros e bytes de cada dono. */
export async function getAdminUsers() {
  const [users, usage] = await Promise.all([
    prisma.user.findMany({ where: { status: AccountStatus.APPROVED }, orderBy: { createdAt: "asc" }, select: userSelect }),
    prisma.book.groupBy({ by: ["userId"], _sum: { fileSize: true }, _count: { _all: true } }),
  ]);

  return {
    users,
    usage: usage.map((row) => ({ userId: row.userId, bytes: row._sum.fileSize ?? 0, books: row._count._all })),
  };
}

/* Aba "Explorar": quantos livros estão ligados às obras compartilhadas. */
export async function getExploreLinkStats() {
  const [books, linkedBooks, works, series] = await Promise.all([
    prisma.book.count(),
    prisma.book.count({ where: { workId: { not: null } } }),
    prisma.work.count(),
    prisma.workSeries.count(),
  ]);

  return { books, linkedBooks, works, series };
}

/* Aba "Sequência": a sequência do admin e os últimos `days` dias dele. */
export async function getAdminStreak(adminId: string, timeZone: string, days: number) {
  const today = todayIn(timeZone);
  const [summary, rows] = await Promise.all([
    getStreakSummary(adminId, timeZone),
    listReadingDays(adminId, addDays(today, -(days - 1)), today),
  ]);

  return { today, summary, rows };
}

/*
 * Aba "Denúncias": abertas e as 30 últimas decididas, com a reincidência
 * de cada conta. Os bugs abertos ainda não vistos passam a vistos depois da
 * resposta (nesta visita ainda aparecem como "Não visto").
 */
export async function getAdminReports() {
  const select = {
    id: true,
    kind: true,
    status: true,
    url: true,
    description: true,
    reporterName: true,
    reporterEmail: true,
    isRightsHolder: true,
    adminNote: true,
    createdAt: true,
    resolvedAt: true,
    reporterNotifiedAt: true,
    seenAt: true,
    reporter: { select: { username: true } },
    targetUser: { select: { id: true, username: true } },
  } as const;

  const [open, decided] = await Promise.all([
    prisma.report.findMany({ where: { status: ReportStatus.OPEN }, orderBy: { createdAt: "asc" }, select }),
    prisma.report.findMany({ where: { status: { not: ReportStatus.OPEN } }, orderBy: { resolvedAt: "desc" }, take: 30, select }),
  ]);

  const targets = [...open, ...decided].flatMap((report) => (report.targetUser ? [report.targetUser.id] : []));
  const strikes = Object.fromEntries(await countStrikes([...new Set(targets)]));

  const unseenBugs = open.filter((report) => report.kind === ReportKind.BUG && !report.seenAt).map((report) => report.id);
  runInBackground(() => markBugsSeen(unseenBugs));

  return { open, decided, strikes: strikes as Record<string, number> };
}

/* Ferramentas de uma denúncia: o comentário citado e, com a conta definida, os livros dela. */
export async function getReportModeration(commentId: number | null, targetId: string | null, booksLimit: number) {
  const [comment, account, books] = await Promise.all([
    commentId
      ? prisma.activityComment.findUnique({
          where: { id: commentId },
          select: { id: true, body: true, user: { select: { username: true } } },
        })
      : null,
    targetId
      ? prisma.user.findUnique({ where: { id: targetId }, select: { status: true, role: true, bio: true } })
      : null,
    targetId
      ? prisma.book.findMany({
          where: { userId: targetId, OR: [{ filePath: { not: null } }, { coverUrl: { not: null } }] },
          orderBy: { title: "asc" },
          take: booksLimit,
          select: { id: true, title: true, filePath: true, coverUrl: true, coverPublicId: true },
        })
      : [],
  ]);

  return { comment, account, books };
}
