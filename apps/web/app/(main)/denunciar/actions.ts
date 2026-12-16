"use server";

import { apiActionResult } from "@/lib/api/server";

/*
 * Denúncia (formulário /denunciar, aberto a visitantes): repassa à API
 * (/v1/reports), que confere os campos, o limite por IP e grava. A regra
 * fica no core (reports/commands.ts).
 */

export type ReportFormState = { error?: string; sent?: boolean };

export async function submitReport(_state: ReportFormState, form: FormData): Promise<ReportFormState> {
  return apiActionResult<ReportFormState>("/v1/reports", { json: Object.fromEntries(form), refresh: false });
}
