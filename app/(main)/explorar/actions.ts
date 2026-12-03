"use server";

import { revalidatePath } from "next/cache";

import { ReadingStatus } from "@/generated/prisma/enums";
import { getApprovedUserId } from "@/lib/auth/session";
import { allowedCoverUrl } from "@/lib/books/covers";
import { prisma } from "@/lib/services/prisma";
import { workHref } from "@/lib/works/rules";

/*
 * Capa que dá para levar para a estante: a de um catálogo. A enviada por
 * alguém (Cloudinary) é dessa pessoa e some quando ela apaga o livro.
 */
function shareableCover(url: string | null) {
  const allowed = allowedCoverUrl(url);

  return allowed && new URL(allowed).hostname !== "res.cloudinary.com" ? allowed : null;
}

/*
 * "Quero ler" do Explorar: põe a obra na estante da pessoa (título, autor,
 * tipo e capa dela), já ligada à obra. Se a pessoa já tem, não duplica.
 */
export async function addWorkToShelf(formData: FormData) {
  const userId = await getApprovedUserId();
  const workId = Number(formData.get("workId"));

  if (!Number.isSafeInteger(workId) || workId <= 0) return;

  const [work, existing] = await Promise.all([
    prisma.work.findFirst({
      where: { id: workId, seriesId: null },
      select: { id: true, title: true, creator: true, type: true, coverUrl: true },
    }),
    prisma.book.findFirst({ where: { userId, workId }, select: { id: true } }),
  ]);

  if (!work || existing) return;

  await prisma.book.create({
    data: {
      userId,
      workId: work.id,
      title: work.title,
      creator: work.creator,
      type: work.type,
      coverUrl: shareableCover(work.coverUrl),
      status: ReadingStatus.WANT_TO_READ,
      progress: { create: {} },
    },
  });

  revalidatePath("/");
  revalidatePath("/library");
  revalidatePath("/explorar");
  revalidatePath(workHref(work.id));
}
