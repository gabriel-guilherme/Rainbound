import { redirect } from "next/navigation";

import AddChooser from "@/components/books/forms/AddChooser";
import NewBookForm from "@/components/books/forms/NewBookForm";
import NewSeriesForm from "@/components/books/forms/NewSeriesForm";
import { requireApprovedUser } from "@/lib/auth/session";
import type { getSeriesForBatch } from "@rainbound/core/series/server/series";
import type { getRecentSpines } from "@rainbound/core/pages/server/newBook";
import type { getSeriesPrefill, getWorkPrefill } from "@rainbound/core/works/server/prefill";

import { apiPageData, apiRequest } from "@/lib/api/server";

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
  await requireApprovedUser();
  const { modo, serie, explorar } = await searchParams;
  const exploreId = typeof explorar === "string" ? Number(explorar) : null;

  if (modo === "serie") {
    if (exploreId !== null) {
      const found = await apiPageData<NonNullable<Awaited<ReturnType<typeof getSeriesPrefill>>>>(
        `/v1/explore/series/${exploreId}/prefill`,
      );

      if ("mySeriesId" in found) redirect(`/library/new?modo=serie&serie=${found.mySeriesId}`);

      return <NewSeriesForm key={`explorar-${exploreId}`} series={null} prefill={found.prefill} />;
    }

    const series =
      typeof serie === "string"
        ? await apiPageData<NonNullable<Awaited<ReturnType<typeof getSeriesForBatch>>>>(
            `/v1/series/${Number(serie) || 0}/batch`,
          )
        : null;

    return <NewSeriesForm key={series?.id ?? "new"} series={series} />;
  }

  if (modo !== "obra") return <AddChooser />;

  const [neighbors, prefill] = await Promise.all([
    apiRequest<Awaited<ReturnType<typeof getRecentSpines>>>("/v1/library/recent-spines", {
      query: { take: NEIGHBOR_COUNT },
    }),
    exploreId !== null
      ? apiPageData<NonNullable<Awaited<ReturnType<typeof getWorkPrefill>>>>(`/v1/explore/works/${exploreId}/prefill`)
      : null,
  ]);

  return <NewBookForm key={exploreId ?? "new"} neighbors={neighbors} prefill={prefill} />;
}
