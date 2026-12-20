import { visibleBooksFor } from "../../books/privacy";
import { prisma } from "@rainbound/db";
import { addDays } from "../../streak/rules";
import { getActivity, VOLUME_GROUP_MS } from "./activity";
import { activityKey, parseActivityKey, type ActivityBookDetail, type ActivityEvent } from "../activityFormat";

/*
 * Página de uma atividade (/atividade/[chave]): a atividade montada pela
 * chave e os livros dela. Quem pode ver é conferido antes, por
 * activityOwnerFor (activityAccess.ts).
 */
/*
 * Uma atividade pela chave (página /atividade/[chave]), montada como no
 * feed: busca a atividade da pessoa até um pouco depois dela (o grupo de
 * volumes usa a chave do mais antigo, e os outros podem ter vindo até
 * VOLUME_GROUP_MS depois) e acha a de mesma chave. Quem pode ver é
 * conferido antes (activityOwnerFor); aqui só monta.
 */
export async function getActivityByKey(viewerId: string, key: string): Promise<ActivityEvent | null> {
  const parsed = parseActivityKey(key);

  if (!parsed) return null;

  let ownerId: string | null = null;
  let at: Date | null = null;

  if (parsed.kind === "streak") {
    ownerId = parsed.userId;
    at = new Date(`${parsed.date}T12:00:00Z`);
  } else {
    const book = await prisma.book.findUnique({
      where: { id: parsed.bookId },
      select: { userId: true, startedAt: true, finishedAt: true },
    });

    ownerId = book?.userId ?? null;
    at = (parsed.kind === "started" ? book?.startedAt : book?.finishedAt) ?? null;
  }

  if (!ownerId || !at) return null;

  const events = await getActivity(
    viewerId,
    [ownerId],
    addDays(at.toISOString().slice(0, 10), 2),
    50,
    new Date(at.getTime() + VOLUME_GROUP_MS + 1),
  );

  return events.find((event) => activityKey(event) === key) ?? null;
}

/*
 * Livros mostrados na página da atividade: o do item ou, num grupo, os
 * volumes dele (os da série com o mesmo verbo entre o primeiro e o
 * último), por número. Marco da sequência não tem livro.
 */
export async function getActivityBooks(
  viewerId: string,
  event: ActivityEvent,
  timeZone: string,
): Promise<ActivityBookDetail[]> {
  if (event.kind === "streak") return [];

  const dateFormatter = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "long", year: "numeric", timeZone });
  const select = {
    id: true,
    title: true,
    creator: true,
    type: true,
    pageCount: true,
    coverUrl: true,
    rating: true,
    volumeNumber: true,
    startedAt: true,
    finishedAt: true,
    workId: true,
  } as const;

  const rows =
    event.kind === "volumes"
      ? await prisma.book.findMany({
          where: {
            userId: event.userId,
            seriesId: event.series.id,
            [event.verb === "started" ? "startedAt" : "finishedAt"]: { gte: event.firstAt, lte: event.at },
            ...visibleBooksFor(viewerId),
          },
          orderBy: [{ volumeNumber: "asc" }, { id: "asc" }],
          select,
        })
      : await prisma.book.findMany({ where: { id: event.bookId, ...visibleBooksFor(viewerId) }, select });

  return rows.map(({ startedAt, finishedAt, ...book }) => ({
    ...book,
    startedOn: startedAt ? dateFormatter.format(startedAt) : null,
    finishedOn: finishedAt ? dateFormatter.format(finishedAt) : null,
  }));
}
