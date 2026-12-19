"use server";

import { redirect } from "next/navigation";

import type { CreatedSeries } from "@rainbound/core/series/contracts";
import { batchEditHref } from "@rainbound/core/series/batch";

import { apiAction, apiActionResult } from "@/lib/api/server";

/*
 * Séries da estante: repassam à API (/v1/series); a regra fica no core
 * (series/commands.ts). Erro de regra volta como `{ error }`.
 */

function toResult(result: unknown): { error?: string } {
  return result && typeof result === "object" && "error" in result ? (result as { error: string }) : {};
}

/*
 * Cria a série com os volumes (ou acrescenta volumes) e abre o primeiro
 * volume novo para completar um por um; sem volumes, a página da série.
 */
export async function createSeriesVolumes(formData: FormData) {
  const result = await apiActionResult<CreatedSeries>("/v1/series", { form: formData });

  if ("error" in result) return result;

  redirect(
    result.firstBookId
      ? batchEditHref(result.firstBookId, result.seriesId, result.volumes)
      : `/library/series/${result.seriesId}`,
  );
}

export async function updateSeries(value: {
  id: unknown;
  name: unknown;
  creator: unknown;
  type: unknown;
  totalVolumes: unknown;
  renameVolumes: unknown;
}) {
  return toResult(
    await apiActionResult(`/v1/series/${Number(value.id)}`, {
      method: "PATCH",
      json: {
        name: String(value.name ?? ""),
        creator: String(value.creator ?? ""),
        type: String(value.type ?? ""),
        totalVolumes: value.totalVolumes == null ? null : String(value.totalVolumes),
        renameVolumes: value.renameVolumes === true,
      },
    }),
  );
}

export async function setSeriesSpineColor(id: number, color: string | null) {
  return toResult(await apiActionResult(`/v1/series/${id}/spine-color`, { method: "PUT", json: { color } }));
}

/* Apaga a série (com "withVolumes", os livros dela também) e volta para a estante. */
export async function deleteSeries(formData: FormData) {
  const id = Number(formData.get("id"));

  if (Number.isSafeInteger(id)) {
    await apiAction(`/v1/series/${id}`, {
      method: "DELETE",
      query: { withVolumes: formData.get("withVolumes") === "on" },
    });
  }

  redirect("/library");
}
