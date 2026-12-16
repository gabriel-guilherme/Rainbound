"use server";

import { apiAction } from "@/lib/api/server";

/* Aceite da versão atual dos Termos e da Política (API: /v1/me/terms). */
export async function acceptTerms() {
  await apiAction("/v1/me/terms");
}
