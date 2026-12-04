import { revalidatePath } from "next/cache";

import { prisma } from "@/lib/services/prisma";

/*
 * Peças das actions do livro (app/(main)/library/[id]/): fora do arquivo
 * "use server" para não virarem actions chamáveis do navegador.
 */

/* Livro do usuário atual; de outra pessoa (ou inexistente) é erro. */
export async function findOwnBook(id: number, userId: string) {
  const book = Number.isInteger(id) ? await prisma.book.findFirst({ where: { id, userId } }) : null;

  if (!book) {
    throw new Error("Livro não encontrado.");
  }

  return book;
}

export type OwnBook = Awaited<ReturnType<typeof findOwnBook>>;

/* Páginas que mostram o livro: Início, estante e a página dele. */
export function revalidateBook(id: number) {
  revalidatePath("/");
  revalidatePath("/library");
  revalidatePath(`/library/${id}`);
}
