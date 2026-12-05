import { notFound, redirect } from "next/navigation";

import AddChooser from "@/components/books/forms/AddChooser";
import NewBookForm from "@/components/books/forms/NewBookForm";
import NewSeriesForm from "@/components/books/forms/NewSeriesForm";
import { requireApprovedUser } from "@/lib/auth/session";
import { spineBookInclude, toSpineBook } from "@/lib/books/spine";
import { getSeriesForBatch } from "@/lib/series/server";
import { prisma } from "@/lib/services/prisma";
import { getSeriesPrefill, getWorkPrefill } from "@/lib/works/prefill";

const NEIGHBOR_COUNT = 4;

/*
 * Cadastro. Sem `?modo=`, a escolha entre obra e série (AddChooser);
 * `?modo=obra`, um livro (NewBookForm, com os livros mais recentes da
 * pessoa para a prévia da prateleira); `?modo=serie`, uma série em lote
 * (NewSeriesForm), ou mais volumes de uma série (`&serie=`). Com
 * `&explorar=` (id da obra ou da série no Explorar), o formulário já vem
 * preenchido com ela ("Colocar na estante"); a série que a pessoa já tem
 * abre o "adicionar volumes" dela.
 */
export default async function NewBookPage({
  searchParams,
}: {
  searchParams: Promise<{ modo?: string | string[]; serie?: string | string[]; explorar?: string | string[] }>;
}) {
  const user = await requireApprovedUser();
  const { modo, serie, explorar } = await searchParams;
  const exploreId = typeof explorar === "string" ? Number(explorar) : null;

  if (modo === "serie") {
    if (exploreId !== null) {
      const found = await getSeriesPrefill(user.id, exploreId);

      if (!found) notFound();
      if ("mySeriesId" in found) redirect(`/library/new?modo=serie&serie=${found.mySeriesId}`);

      return <NewSeriesForm key={`explorar-${exploreId}`} series={null} prefill={found.prefill} />;
    }

    const series = typeof serie === "string" ? await getSeriesForBatch(user.id, Number(serie)) : null;

    if (typeof serie === "string" && !series) notFound();

    return <NewSeriesForm key={series?.id ?? "new"} series={series} />;
  }

  if (modo !== "obra") return <AddChooser />;

  const [neighbors, prefill] = await Promise.all([
    prisma.book.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: NEIGHBOR_COUNT,
      include: spineBookInclude,
    }),
    exploreId !== null ? getWorkPrefill(user.id, exploreId) : null,
  ]);

  if (exploreId !== null && !prefill) notFound();

  return <NewBookForm key={exploreId ?? "new"} neighbors={neighbors.map(toSpineBook)} prefill={prefill} />;
}
