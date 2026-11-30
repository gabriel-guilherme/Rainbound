import NewBookForm from "@/components/books/forms/NewBookForm";
import { requireApprovedUser } from "@/lib/auth/session";
import { toSpineBook } from "@/lib/books/spine";
import { prisma } from "@/lib/services/prisma";

const NEIGHBOR_COUNT = 4;

/*
 * Cadastro de livro. O formulário é de cliente (NewBookForm); aqui só
 * buscamos os livros mais recentes da pessoa para a prévia da prateleira.
 */
export default async function NewBookPage() {
  const user = await requireApprovedUser();

  const neighbors = await prisma.book.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    take: NEIGHBOR_COUNT,
    include: { progress: true },
  });

  return <NewBookForm neighbors={neighbors.map(toSpineBook)} />;
}
