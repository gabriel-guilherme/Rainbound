"use server";

import type { ShelfActionState } from "@rainbound/core/library/server/exploreCommands";

import { apiActionResult } from "@/lib/api/server";

/*
 * Atalhos do Explorar para pôr na estante ("Quero ler", "+ Série na
 * estante" e pôr numa série sua): repassam à API (/v1/explore/...); a regra
 * fica no core (works/commands.ts). Erros voltam como { error } para o
 * botão mostrar.
 */

export type { ShelfActionState };

function shortcut(path: string) {
  return (_previous: ShelfActionState, formData: FormData) =>
    apiActionResult<ShelfActionState>(`/v1/explore/${path}`, { form: formData });
}

export async function addWorkToShelf(previous: ShelfActionState, formData: FormData): Promise<ShelfActionState> {
  return shortcut("want-to-read")(previous, formData);
}

export async function addSeriesToShelf(previous: ShelfActionState, formData: FormData): Promise<ShelfActionState> {
  return shortcut("series-to-shelf")(previous, formData);
}

export async function addWorkToMySeries(previous: ShelfActionState, formData: FormData): Promise<ShelfActionState> {
  return shortcut("add-to-my-series")(previous, formData);
}
