import { ReportKind, ReportStatus } from "@/generated/prisma/enums";

/*
 * Denúncias: tipos, limites e textos. Arquivo puro (cliente e servidor).
 */

export const REPORT_KIND_OPTIONS = [
  {
    value: ReportKind.COPYRIGHT,
    label: "Direitos autorais",
    hint: "Uma obra sua (ou de quem você representa) usada sem autorização.",
  },
  {
    value: ReportKind.ABUSE,
    label: "Conteúdo ofensivo ou ilegal",
    hint: "Assédio, discurso de ódio, ameaça, dados pessoais expostos, perfil falso.",
  },
  {
    value: ReportKind.OTHER,
    label: "Outro problema",
    hint: "Qualquer outra coisa que viole os Termos de Uso.",
  },
] as const;

export const REPORT_KIND_LABEL: Record<ReportKind, string> = {
  COPYRIGHT: "Direitos autorais",
  ABUSE: "Ofensivo ou ilegal",
  OTHER: "Outro",
};

export const REPORT_STATUS_LABEL: Record<ReportStatus, string> = {
  OPEN: "Aberta",
  RESOLVED: "Resolvida",
  DISMISSED: "Descartada",
};

export const MAX_REPORT_DESCRIPTION = 4000;
export const MAX_REPORT_NAME = 120;
export const MAX_REPORT_URL = 500;
export const MAX_ADMIN_NOTE = 1000;

/* Envios por endereço IP numa hora (o formulário é aberto a visitantes). */
export const REPORTS_PER_HOUR = 5;

export function isReportKind(value: unknown): value is ReportKind {
  return Object.values(ReportKind).includes(value as ReportKind);
}

export function isReportStatus(value: unknown): value is ReportStatus {
  return Object.values(ReportStatus).includes(value as ReportStatus);
}

export function reportHref(path: string) {
  return `/denunciar?url=${encodeURIComponent(path)}`;
}
