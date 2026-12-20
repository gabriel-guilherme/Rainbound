import { prisma } from "@rainbound/db";

import { spineBookInclude, toSpineBook } from "../../books/spine";

/* Os últimos livros da pessoa (vizinhos na estante do formulário de cadastro). */
export async function getRecentSpines(userId: string, take: number) {
  const books = await prisma.book.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take,
    include: spineBookInclude,
  });

  return books.map(toSpineBook);
}
