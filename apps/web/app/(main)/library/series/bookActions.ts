"use server";

import type { listMySeriesCandidates as listCandidates, listMySeriesSlots as listSlots } from "@rainbound/core/library/server/seriesBookCommands";

import { apiActionResult, apiRequest } from "@/lib/api/server";

/*
 * Livros que já estão na estante entrando numa série (ou saindo): repassam
 * à API; a regra fica no core (series/bookCommands.ts).
 */

function toResult(result: unknown): { error?: string } {
  return result && typeof result === "object" && "error" in result ? (result as { error: string }) : {};
}

export async function listMySeriesSlots() {
  return apiRequest<Awaited<ReturnType<typeof listSlots>>>("/v1/series/slots");
}

export async function listMySeriesCandidates(seriesId: number) {
  return apiRequest<Awaited<ReturnType<typeof listCandidates>>>(`/v1/series/${seriesId}/candidates`);
}

export async function addBooksToSeries(seriesId: number, entries: { bookId: number; volume: unknown }[]) {
  return toResult(await apiActionResult(`/v1/series/${seriesId}/books`, { json: { entries } }));
}

export async function setBookSeries(bookId: number, seriesId: number | null, volume: unknown) {
  return toResult(await apiActionResult(`/v1/books/${bookId}/series`, { method: "PUT", json: { seriesId, volume } }));
}
