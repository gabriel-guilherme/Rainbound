import { ReportKind } from "@rainbound/db/enums";

import { isComplaintKind, MAX_BUG_DEVICE, MAX_REPORT_DESCRIPTION, MAX_REPORT_NAME, MAX_REPORT_URL } from "../rules";
import { createReport, isReportRateLimited } from "./reports";

/*
 * Denúncias (formulário /denunciar, aberto a visitantes) e relatos de bug
 * (/relatar-bug). Erro de regra volta como `{ error }`.
 */

type Reporter = { id: string; username: string; email: string } | null;

type ReportResult = { error?: string; sent?: boolean };

function text(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

export async function submitComplaint(
  reporter: Reporter,
  input: Record<string, unknown>,
  ipAddress: string | null,
): Promise<ReportResult> {
  /* Campo escondido preenchido: robô. Responde como enviado e não grava. */
  if (text(input.website)) return { sent: true };

  const kind = input.kind;
  const url = text(input.url).slice(0, MAX_REPORT_URL) || null;
  const description = text(input.description);
  const isRightsHolder = input.rightsHolder === "on" || input.rightsHolder === true;

  if (!isComplaintKind(kind)) return { error: "Escolha o tipo da denúncia." };
  if (description.length < 10) return { error: "Conte o que aconteceu (pelo menos 10 caracteres)." };
  if (description.length > MAX_REPORT_DESCRIPTION) {
    return { error: `A descrição pode ter até ${MAX_REPORT_DESCRIPTION} caracteres.` };
  }
  if (kind === ReportKind.COPYRIGHT && !isRightsHolder) {
    return { error: "Em denúncias de direitos autorais, confirme que você é o titular ou o representa." };
  }

  const reporterName = reporter ? reporter.username : text(input.name).slice(0, MAX_REPORT_NAME);
  const reporterEmail = reporter ? reporter.email : text(input.email).slice(0, 254);

  if (!reporterName) return { error: "Informe seu nome." };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(reporterEmail)) return { error: "Informe um e-mail válido para a resposta." };

  if (await isReportRateLimited(ipAddress)) {
    return { error: "Muitas denúncias enviadas daqui. Espere um pouco ou escreva para o e-mail de contato." };
  }

  await createReport({
    kind,
    url,
    description,
    reporterId: reporter?.id ?? null,
    reporterName,
    reporterEmail,
    isRightsHolder: kind === ReportKind.COPYRIGHT && isRightsHolder,
    ipAddress,
  });

  return { sent: true };
}

export async function submitBugReport(
  reporter: NonNullable<Reporter>,
  input: Record<string, unknown>,
  ipAddress: string | null,
): Promise<ReportResult> {
  const url = text(input.url).slice(0, MAX_REPORT_URL) || null;
  const description = text(input.description);
  const device = text(input.device).slice(0, MAX_BUG_DEVICE);

  if (description.length < 10) return { error: "Conte o que aconteceu (pelo menos 10 caracteres)." };
  if (description.length > MAX_REPORT_DESCRIPTION) {
    return { error: `A descrição pode ter até ${MAX_REPORT_DESCRIPTION} caracteres.` };
  }

  if (await isReportRateLimited(ipAddress)) {
    return { error: "Muitos envios daqui. Espere um pouco e tente de novo." };
  }

  await createReport({
    kind: ReportKind.BUG,
    url,
    description: device ? `${description}\n\nAparelho: ${device}` : description,
    reporterId: reporter.id,
    reporterName: reporter.username,
    reporterEmail: reporter.email,
    isRightsHolder: false,
    ipAddress,
  });

  return { sent: true };
}
