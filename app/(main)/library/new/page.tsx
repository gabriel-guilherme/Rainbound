import { notFound } from "next/navigation";

import AddChooser from "@/components/books/forms/AddChooser";
import NewBookForm from "@/components/books/forms/NewBookForm";
import NewSeriesForm from "@/components/books/forms/NewSeriesForm";
import { requireApprovedUser } from "@/lib/auth/session";
import { toSpineBook } from "@/lib/books/spine";
import { getSeriesForBatch } from "@/lib/series/server";
import { prisma } from "@/lib/services/prisma";

const NEIGHBOR_COUNT = 4;

/*
 * Cadastro. Sem `?modo=`, a escolha entre obra e série (AddChooser);
 * `?modo=obra`, um livro (NewBookForm, com os livros mais recentes da
 * pessoa para a prévia da prateleira); `?modo=serie`, uma série em lote
 * (NewSeriesForm), ou mais volumes de uma série (`&serie=`).
 */
export default async function NewBookPage({
  searchParams,
}: {
  searchParams: Promise<{ modo?: string | string[]; serie?: string | string[] }>;
}) {
  const user = await requireApprovedUser();
  const { modo, serie } = await searchParams;

  if (modo === "serie") {
    const series = typeof serie === "string" ? await getSeriesForBatch(user.id, Number(serie)) : null;

    if (typeof serie === "string" && !series) notFound();

    return <NewSeriesForm key={series?.id ?? "new"} series={series} />;
  }

  if (modo !== "obra") return <AddChooser />;

  const neighbors = await prisma.book.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    take: NEIGHBOR_COUNT,
    include: { progress: true },
  });

  return <NewBookForm neighbors={neighbors.map(toSpineBook)} />;
}
