"use server";

import { ReportKind } from "@/generated/prisma/enums";
import { getCurrentUser } from "@/lib/auth/session";
import {
  isComplaintKind,
  MAX_REPORT_DESCRIPTION,
  MAX_REPORT_NAME,
  MAX_REPORT_URL,
} from "@/lib/reports/rules";
import { createReport, getClientIp, isReportRateLimited } from "@/lib/reports/server";

export type ReportFormState = { error?: string; sent?: boolean };

/*
 * Denúncia (/denunciar). Aberta a visitantes: quem tem conta manda com o
 * próprio nome e e-mail; os outros informam. O campo "website" fica
 * escondido: preenchido, é robô (finge que enviou).
 */
export async function submitReport(_state: ReportFormState, form: FormData): Promise<ReportFormState> {
  if (String(form.get("website") ?? "")) return { sent: true };

  const kind = form.get("kind");
  const url = String(form.get("url") ?? "").trim().slice(0, MAX_REPORT_URL) || null;
  const description = String(form.get("description") ?? "").trim();
  const isRightsHolder = form.get("rightsHolder") === "on";

  if (!isComplaintKind(kind)) return { error: "Escolha o tipo da denúncia." };

  if (description.length < 10) return { error: "Conte o que aconteceu (pelo menos 10 caracteres)." };

  if (description.length > MAX_REPORT_DESCRIPTION) {
    return { error: `A descrição pode ter até ${MAX_REPORT_DESCRIPTION} caracteres.` };
  }

  if (kind === ReportKind.COPYRIGHT && !isRightsHolder) {
    return { error: "Em denúncias de direitos autorais, confirme que você é o titular ou o representa." };
  }

  const user = await getCurrentUser();
  const reporterName = user ? user.username : String(form.get("name") ?? "").trim().slice(0, MAX_REPORT_NAME);
  const reporterEmail = user ? user.email : String(form.get("email") ?? "").trim().slice(0, 254);

  if (!reporterName) return { error: "Informe seu nome." };

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(reporterEmail)) return { error: "Informe um e-mail válido para a resposta." };

  const ipAddress = await getClientIp();

  if (await isReportRateLimited(ipAddress)) {
    return { error: "Muitas denúncias enviadas daqui. Espere um pouco ou escreva para o e-mail de contato." };
  }

  await createReport({
    kind,
    url,
    description,
    reporterId: user?.id ?? null,
    reporterName,
    reporterEmail,
    isRightsHolder: kind === ReportKind.COPYRIGHT && isRightsHolder,
    ipAddress,
  });

  return { sent: true };
}
