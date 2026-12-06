"use server";

import { ReportKind } from "@/generated/prisma/enums";
import { requireApprovedUser } from "@/lib/auth/session";
import { MAX_BUG_DEVICE, MAX_REPORT_DESCRIPTION, MAX_REPORT_URL } from "@/lib/reports/rules";
import { createReport, getClientIp, isReportRateLimited } from "@/lib/reports/server";

export type BugReportFormState = { error?: string; sent?: boolean };

/*
 * Relato de bug (/relatar-bug, pelo menu da conta). Vai para as denúncias
 * do admin como `ReportKind.BUG`, com o navegador e a tela no fim da
 * descrição.
 */
export async function submitBugReport(_state: BugReportFormState, form: FormData): Promise<BugReportFormState> {
  const user = await requireApprovedUser();

  const url = String(form.get("url") ?? "").trim().slice(0, MAX_REPORT_URL) || null;
  const description = String(form.get("description") ?? "").trim();
  const device = String(form.get("device") ?? "").trim().slice(0, MAX_BUG_DEVICE);

  if (description.length < 10) return { error: "Conte o que aconteceu (pelo menos 10 caracteres)." };

  if (description.length > MAX_REPORT_DESCRIPTION) {
    return { error: `A descrição pode ter até ${MAX_REPORT_DESCRIPTION} caracteres.` };
  }

  const ipAddress = await getClientIp();

  if (await isReportRateLimited(ipAddress)) {
    return { error: "Muitos envios daqui. Espere um pouco e tente de novo." };
  }

  await createReport({
    kind: ReportKind.BUG,
    url,
    description: device ? `${description}\n\nAparelho: ${device}` : description,
    reporterId: user.id,
    reporterName: user.username,
    reporterEmail: user.email,
    isRightsHolder: false,
    ipAddress,
  });

  return { sent: true };
}
