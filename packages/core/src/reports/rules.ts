import { ReportKind, ReportStatus } from "@rainbound/db/enums";

/*
 * Denúncias e relatos de bug: tipos, limites e textos. Arquivo puro
 * (cliente e servidor). Bug usa o mesmo modelo (`ReportKind.BUG`), mas tem
 * formulário próprio (/relatar-bug) e não aparece entre os tipos de denúncia.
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
  BUG: "Bug",
};

export const REPORT_STATUS_LABEL: Record<ReportStatus, string> = {
  OPEN: "Aberta",
  RESOLVED: "Resolvida",
  DISMISSED: "Descartada",
};

/* Bug: não visto, visto (o admin abriu a aba) e resolvido. */
export function bugStatusLabel(report: { status: ReportStatus; seenAt: Date | null }) {
  if (report.status !== ReportStatus.OPEN) return "Resolvido";

  return report.seenAt ? "Visto" : "Não visto";
}

export const MAX_REPORT_DESCRIPTION = 4000;
export const MAX_REPORT_NAME = 120;
export const MAX_REPORT_URL = 500;
export const MAX_ADMIN_NOTE = 1000;

/* Envios por endereço IP numa hora (o formulário é aberto a visitantes). */
export const REPORTS_PER_HOUR = 5;

/* Tipos aceitos no formulário de denúncia (sem o de bug). */
export function isComplaintKind(value: unknown): value is ReportKind {
  return REPORT_KIND_OPTIONS.some((option) => option.value === value);
}

/* Navegador e tela de quem relatou um bug, gravados junto da descrição. */
export const MAX_BUG_DEVICE = 300;

export function isReportStatus(value: unknown): value is ReportStatus {
  return Object.values(ReportStatus).includes(value as ReportStatus);
}

export function reportHref(path: string) {
  return `/denunciar?url=${encodeURIComponent(path)}`;
}

export function bugReportHref(path: string) {
  return `/relatar-bug?url=${encodeURIComponent(path)}`;
}

/* Comentário citado no endereço da denúncia (".../atividade/x#comentario-12"). */
export function commentIdFromUrl(url: string | null) {
  const match = url?.match(/#comentario-(\d+)/);

  return match ? Number(match[1]) : null;
}
