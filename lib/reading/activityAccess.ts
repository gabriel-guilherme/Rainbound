import { AccountStatus } from "@/generated/prisma/enums";

import { visibleBooksFor } from "../books/privacy";
import { prisma } from "../services/prisma";
import { dateKeyToUtc } from "../streak/rules";
import { parseActivityKey } from "./activityFormat";

/*
 * Quem pode ver uma atividade (e, com isso, curtir, comentar e abrir a
 * página dela): a própria, ou a de um perfil público de conta aprovada
 * com livro não privado (as mesmas regras do widget e da aba Atividade).
 * Devolve o dono, ou null.
 */
export async function activityOwnerFor(viewerId: string, key: unknown): Promise<string | null> {
  const parsed = parseActivityKey(key);

  if (!parsed) return null;

  let ownerId: string | null;

  if (parsed.kind === "streak") {
    const day = await prisma.readingDay.findFirst({
      where: { userId: parsed.userId, date: dateKeyToUtc(parsed.date), goalMet: true },
      select: { userId: true },
    });

    ownerId = day?.userId ?? null;
  } else {
    const book = await prisma.book.findFirst({
      where: {
        id: parsed.bookId,
        ...(parsed.kind === "started" ? { startedAt: { not: null } } : { finishedAt: { not: null } }),
        ...visibleBooksFor(viewerId),
      },
      select: { userId: true },
    });

    ownerId = book?.userId ?? null;
  }

  if (!ownerId || ownerId === viewerId) return ownerId;

  const owner = await prisma.user.findFirst({
    where: { id: ownerId, status: AccountStatus.APPROVED, isProfilePublic: true },
    select: { id: true },
  });

  return owner ? ownerId : null;
}
