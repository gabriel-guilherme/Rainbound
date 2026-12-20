"use server";

import { redirect } from "next/navigation";

import type { BatchStep } from "@rainbound/core/library/server/batchCommands";
import { batchEditHref } from "@rainbound/core/series/batch";

import { apiAction, apiActionResult } from "@/lib/api/server";

/*
 * Edição em sequência do cadastro em lote e capas dos volumes: repassam à
 * API (/v1/series/batch, /v1/series/{id}/covers); a regra fica no core
 * (series/batchCommands.ts). Pular e trocar seguem para o próximo volume do
 * lote ou para a página da série.
 */

function nextHref(step: BatchStep) {
  if (step.seriesId === null) return "/library";

  return step.nextBookId
    ? batchEditHref(step.nextBookId, step.seriesId, step.volumes)
    : `/library/series/${step.seriesId}`;
}

export async function skipBatchVolume(formData: FormData) {
  const step = await apiAction<BatchStep>("/v1/series/batch/skip", {
    json: {
      bookId: Number(formData.get("bookId")),
      seriesId: Number(formData.get("seriesId")),
      volumes: String(formData.get("volumes") ?? ""),
    },
  });

  redirect(nextHref(step));
}

export async function replaceBatchVolume(
  batch: { bookId: number; seriesId: number; volumes: string },
  pickedId: number,
) {
  const result = await apiActionResult<BatchStep>("/v1/series/batch/replace", { json: { batch, pickedId } });

  if ("error" in result) return result;

  redirect(nextHref(result));
}

export async function setVolumeCovers(
  seriesId: number,
  entries: { bookId: number; coverUrl: string }[],
): Promise<{ error?: string }> {
  const result = await apiActionResult(`/v1/series/${seriesId}/covers`, { method: "PUT", json: { entries } });

  return result && typeof result === "object" && "error" in result ? (result as { error: string }) : {};
}
