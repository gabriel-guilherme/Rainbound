import { prisma } from "../services/prisma";
import { addDays, dateKeyToUtc, utcToDateKey } from "../streak/rules";
import { todayIn } from "../streak/server";
import { visibleBooksFor } from "../books/privacy";
import { ReadingStatus } from "@/generated/prisma/enums";
import type { ActivityEvent, ActivitySeries } from "./activityFormat";

export type { ActivityEvent } from "./activityFormat";

/*
 * Atividade recente (widget "Atividade recente" e aba Atividade de
 * /pessoas), montada com o que já está no banco, sem tabela de eventos:
 * - começou um livro (Book.startedAt);
 * - terminou um livro (Book.finishedAt, com a nota);
 * - marcos da sequência (ReadingDay.goalMet): 7, 30, 50, 100, 200 e 365
 *   dias seguidos.
 * Volumes de série levam a série; vários da mesma série começados ou
 * terminados juntos viram um item só (`groupVolumes`), e o que fecha a
 * série (todos lidos, total conhecido) marca "completou a série".
 */

/* Até quantos dias para trás a atividade olha. */
export const ACTIVITY_WINDOW_DAYS = 120;

const STREAK_MILESTONES = [7, 30, 50, 100, 200, 365];

/* Volumes da mesma série com até isso entre eles viram um item só. */
export const VOLUME_GROUP_MS = 24 * 60 * 60 * 1000;

/*
 * Livros lidos a mais por tipo de evento, para os grupos de volumes não
 * gastarem a página toda (um lote de 30 volumes vira um item).
 */
const RAW_PER_ITEM = 4;

const BOOK_SELECT = {
  id: true,
  userId: true,
  title: true,
  coverUrl: true,
  volumeNumber: true,
  series: { select: { id: true, name: true, workSeriesId: true, totalVolumes: true } },
} as const;

type BookEvent = Extract<ActivityEvent, { kind: "started" | "finished" }>;

/*
 * Junta, na ordem do mais novo ao mais antigo, os volumes seguidos da
 * mesma pessoa, série e verbo com até VOLUME_GROUP_MS entre o mais novo
 * do grupo e cada um. Um volume sozinho continua como está.
 */
function groupVolumes(events: BookEvent[]): ActivityEvent[] {
  const groups = new Map<string, BookEvent[][]>();
  const order: BookEvent[][] = [];

  for (const event of events) {
    if (!event.series) {
      order.push([event]);
      continue;
    }

    const key = `${event.userId}:${event.kind}:${event.series.id}`;
    const open = groups.get(key)?.at(-1);

    if (open && open[0].at.getTime() - event.at.getTime() <= VOLUME_GROUP_MS) {
      open.push(event);
    } else {
      const group = [event];
      groups.set(key, [...(groups.get(key) ?? []), group]);
      order.push(group);
    }
  }

  return order.map((group): ActivityEvent => {
    const [newest] = group;

    if (group.length === 1 || !newest.series) return newest;

    const numbers = group.map((event) => event.volumeNumber).filter((value) => value !== null);

    return {
      kind: "volumes",
      verb: newest.kind,
      userId: newest.userId,
      at: newest.at,
      firstAt: group[group.length - 1].at,
      series: newest.series,
      count: group.length,
      range: numbers.length ? [Math.min(...numbers), Math.max(...numbers)] : null,
      covers: group.slice(0, 3).map((event) => ({ bookId: event.bookId, coverUrl: event.coverUrl })),
      oldestBookId: group[group.length - 1].bookId,
      completesSeries: group.some((event) => event.kind === "finished" && event.completesSeries),
    };
  });
}

/*
 * Séries que cada volume terminado fecha: total conhecido, todos lidos e
 * ele é o último terminado. Conta todos os volumes da pessoa na série
 * (também os privados: só decide o "completou", sem mostrar nenhum).
 */
async function completedSeries(finished: { seriesId: number; totalVolumes: number | null }[]) {
  const ids = [...new Set(finished.filter((book) => book.totalVolumes).map((book) => book.seriesId))];

  if (ids.length === 0) return new Map<number, Date>();

  const rows = await prisma.book.groupBy({
    by: ["seriesId"],
    where: { seriesId: { in: ids }, status: ReadingStatus.READ },
    _count: { _all: true },
    _max: { finishedAt: true },
  });

  const totals = new Map(finished.map((book) => [book.seriesId, book.totalVolumes ?? 0]));

  /* Série completa → quando o último volume foi terminado. */
  return new Map(
    rows
      .filter((row) => row.seriesId !== null && row._max.finishedAt && row._count._all >= (totals.get(row.seriesId) ?? Infinity))
      .map((row) => [row.seriesId!, row._max.finishedAt!]),
  );
}

function seriesRef(series: { id: number; name: string; workSeriesId: number | null } | null): ActivitySeries | null {
  return series ? { id: series.id, name: series.name, workSeriesId: series.workSeriesId } : null;
}

function streakMilestones(metDates: string[]) {
  const events: { date: string; days: number }[] = [];
  let run = 0;
  let previous: string | null = null;

  for (const date of [...metDates].sort()) {
    run = previous !== null && addDays(previous, 1) === date ? run + 1 : 1;
    previous = date;

    if (STREAK_MILESTONES.includes(run)) events.push({ date, days: run });
  }

  return events;
}

/*
 * Atividade de várias pessoas, do mais novo ao mais antigo, a partir de
 * `today` ("AAAA-MM-DD"; a janela conta para trás dele). Livros privados
 * só entram quando são de `viewerId`.
 */
export async function getActivity(
  viewerId: string | null,
  userIds: string[],
  today: string,
  limit: number,
  /* Só eventos antes deste instante (página seguinte da aba Atividade). */
  before: Date | null = null,
): Promise<ActivityEvent[]> {
  if (userIds.length === 0) return [];

  const since = dateKeyToUtc(addDays(today, -ACTIVITY_WINDOW_DAYS));
  /* A sequência precisa de dias antes da janela para contar os marcos. */
  const streakSince = dateKeyToUtc(addDays(today, -ACTIVITY_WINDOW_DAYS - 365));
  const userId = { in: userIds };
  const range = { gte: since, ...(before ? { lt: before } : {}) };

  const [started, finished, metDays] = await Promise.all([
    prisma.book.findMany({
      where: { userId, startedAt: range, ...visibleBooksFor(viewerId) },
      orderBy: { startedAt: "desc" },
      take: limit * RAW_PER_ITEM,
      select: { ...BOOK_SELECT, startedAt: true },
    }),
    prisma.book.findMany({
      where: { userId, finishedAt: range, ...visibleBooksFor(viewerId) },
      orderBy: { finishedAt: "desc" },
      take: limit * RAW_PER_ITEM,
      select: { ...BOOK_SELECT, finishedAt: true, rating: true },
    }),
    prisma.readingDay.findMany({
      where: { userId, goalMet: true, date: { gte: streakSince } },
      select: { userId: true, date: true },
    }),
  ]);

  const metByUser = new Map<string, string[]>();

  for (const day of metDays) {
    const dates = metByUser.get(day.userId) ?? [];
    dates.push(utcToDateKey(day.date));
    metByUser.set(day.userId, dates);
  }

  const completed = await completedSeries(
    finished.flatMap((book) => (book.series ? [{ seriesId: book.series.id, totalVolumes: book.series.totalVolumes }] : [])),
  );

  const bookEvents: BookEvent[] = [
    ...started.map((book) => ({
      kind: "started" as const,
      userId: book.userId!,
      at: book.startedAt!,
      bookId: book.id,
      title: book.title,
      coverUrl: book.coverUrl,
      series: seriesRef(book.series),
      volumeNumber: book.volumeNumber,
    })),
    ...finished.map((book) => ({
      kind: "finished" as const,
      userId: book.userId!,
      at: book.finishedAt!,
      bookId: book.id,
      title: book.title,
      coverUrl: book.coverUrl,
      rating: book.rating,
      series: seriesRef(book.series),
      volumeNumber: book.volumeNumber,
      completesSeries: Boolean(book.series && completed.get(book.series.id)?.getTime() === book.finishedAt!.getTime()),
    })),
  ].sort((a, b) => b.at.getTime() - a.at.getTime());

  const events: ActivityEvent[] = [
    ...groupVolumes(bookEvents),
    ...[...metByUser].flatMap(([owner, dates]) =>
      streakMilestones(dates)
        .filter(({ date }) => dateKeyToUtc(date) >= since)
        .filter(({ date }) => !before || new Date(`${date}T12:00:00Z`) < before)
        .map(({ date, days }) => ({
          kind: "streak" as const,
          userId: owner,
          /* Meio-dia do dia do marco, para cair no dia certo em qualquer fuso. */
          at: new Date(`${date}T12:00:00Z`),
          days,
        })),
    ),
  ];

  return events.sort((a, b) => b.at.getTime() - a.at.getTime()).slice(0, limit);
}

export function getRecentActivity(userId: string, timeZone: string, limit: number, isOwner: boolean) {
  return getActivity(isOwner ? userId : null, [userId], todayIn(timeZone), limit);
}
