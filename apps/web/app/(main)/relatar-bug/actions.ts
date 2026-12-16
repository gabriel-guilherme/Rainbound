"use server";

import { apiActionResult } from "@/lib/api/server";

/* Relato de bug (menu da conta): repassa à API (/v1/bug-reports). */

export type BugReportFormState = { error?: string; sent?: boolean };

export async function submitBugReport(_state: BugReportFormState, form: FormData): Promise<BugReportFormState> {
  return apiActionResult<BugReportFormState>("/v1/bug-reports", { json: Object.fromEntries(form), refresh: false });
}
