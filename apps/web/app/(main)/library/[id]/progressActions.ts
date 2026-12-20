"use server";

import type { ManualProgressEntry } from "@rainbound/core/reading/server/progress";

import { apiAction } from "@/lib/api/server";

/*
 * Registro de leitura na página do livro (páginas lidas fora do site e o
 * modo capítulo): repassam à API; a regra fica no core
 * (books/progressCommands.ts).
 */

export async function logReadingProgress(id: number, entry: ManualProgressEntry) {
  await apiAction(`/v1/books/${id}/progress`, { json: entry });
}

export async function logChapterProgress(id: number, chapter: number) {
  await apiAction(`/v1/books/${id}/chapter`, { json: { chapter } });
}

export async function updateChapterRelease(
  id: number,
  release: { releaseStatus: unknown; releaseWeekday: unknown; latestChapter: unknown },
) {
  await apiAction(`/v1/books/${id}/release`, { method: "PUT", json: release });
}
