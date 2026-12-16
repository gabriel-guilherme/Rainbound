"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { CreatedBookSchema, StorageUsageSchema, UploadTicketSchema } from "@rainbound/contracts/books";
import type { getBookQuickViewData } from "@rainbound/core/books/quickView";

import { apiRequest, apiRequestOrNull, isUserFacingError } from "@/lib/api/server";

/*
 * Actions da estante. As da migração para a API (piloto: cadastro, envio do
 * arquivo e espaço) só repassam à API (apps/api, /v1) com o cookie da
 * pessoa e cuidam do que é do Next: revalidar as páginas e redirecionar.
 * A regra fica no core (packages/core/src/books/commands.ts).
 *
 * Erro que a pessoa pode corrigir volta como `{ error }`, e não como
 * exceção: em produção o Next esconde a mensagem de erros lançados em
 * Server Actions.
 */

/*
 * URL assinada para o navegador enviar o arquivo do livro direto ao R2.
 * `bookId`: livro cujo arquivo será trocado (edição).
 */
export async function requestBookUpload(fileName: string, size: number, bookId?: number) {
  try {
    return await apiRequest("/v1/books/uploads", {
      method: "POST",
      json: {
        fileName: String(fileName),
        size: Number(size),
        ...(Number.isInteger(bookId) ? { bookId } : {}),
      },
      schema: UploadTicketSchema,
    });
  } catch (error) {
    if (isUserFacingError(error)) return { error: error.message };

    throw error;
  }
}

export async function getBookQuickView(bookId: number) {
  if (!Number.isInteger(bookId) || bookId <= 0) return null;

  return apiRequestOrNull<NonNullable<Awaited<ReturnType<typeof getBookQuickViewData>>>>(`/v1/books/${bookId}/quick-view`);
}

export async function getMyStorageUsage() {
  return apiRequest("/v1/storage", { schema: StorageUsageSchema });
}

export async function createBook(formData: FormData) {
  let created;

  try {
    created = await apiRequest("/v1/books", { method: "POST", form: formData, schema: CreatedBookSchema });
  } catch (error) {
    /* Volume ocupado, campos faltando: a mensagem chega à pessoa. */
    if (isUserFacingError(error)) return { error: error.message };

    throw error;
  }

  revalidatePath("/");
  revalidatePath("/library");
  if (created.seriesId) revalidatePath(`/library/series/${created.seriesId}`);

  redirect("/library");
}
