import { headers } from "next/headers";

import { ReportKind, ReportStatus } from "@/generated/prisma/enums";
import { bugFixedEmail, newBugReportEmail, newReportEmail, reportDecisionEmail } from "@/lib/auth/emails";
import { getRequestIp } from "@/lib/legal/accessLog";
import { sendEmailLater } from "@/lib/services/email";
import { prisma } from "@/lib/services/prisma";

import { REPORT_KIND_LABEL, REPORTS_PER_HOUR } from "./rules";

/*
 * Denúncias no banco: criar (formulário /denunciar, aberto a visitantes,
 * e os relatos de bug de /relatar-bug),
 * avisar quem denunciou da decisão e contar a reincidência de uma conta
 * (denúncias resolvidas ligadas a ela).
 */

/* IP de quem enviou a denúncia (mesma leitura dos registros de acesso). */
export async function getClientIp() {
  return getRequestIp(await headers());
}

export async function isReportRateLimited(ipAddress: string | null) {
  if (!ipAddress) return false;

  const recent = await prisma.report.count({
    where: { ipAddress, createdAt: { gte: new Date(Date.now() - 60 * 60 * 1000) } },
  });

  return recent >= REPORTS_PER_HOUR;
}

type NewReport = {
  kind: ReportKind;
  url: string | null;
  description: string;
  reporterId: string | null;
  reporterName: string;
  reporterEmail: string;
  isRightsHolder: boolean;
  ipAddress: string | null;
};

export async function createReport(data: NewReport) {
  await prisma.report.create({ data });

  const adminEmail = process.env.ADMIN_EMAIL?.trim();

  if (adminEmail) {
    const reporter = `${data.reporterName} (${data.reporterEmail})`;

    sendEmailLater(
      data.kind === ReportKind.BUG
        ? newBugReportEmail(adminEmail, reporter, data.url, data.description)
        : newReportEmail(adminEmail, REPORT_KIND_LABEL[data.kind], reporter, data.url, data.description),
    );
  }
}

/*
 * O que espera o admin nas denúncias (aviso do avatar e da aba): denúncias
 * abertas e bugs ainda não vistos.
 */
export function countPendingReports() {
  return prisma.report.count({
    where: { status: ReportStatus.OPEN, OR: [{ kind: { not: ReportKind.BUG } }, { seenAt: null }] },
  });
}

/* Bugs abertos que o admin acabou de ver na aba (passam a "Visto"). */
export async function markBugsSeen(ids: number[]) {
  if (ids.length === 0) return;

  await prisma.report.updateMany({
    where: { id: { in: ids }, kind: ReportKind.BUG, seenAt: null },
    data: { seenAt: new Date() },
  });
}

/* Denúncias resolvidas contra cada conta (reincidência), para o admin. */
export async function countStrikes(userIds: string[]) {
  if (userIds.length === 0) return new Map<string, number>();

  const groups = await prisma.report.groupBy({
    by: ["targetUserId"],
    where: { targetUserId: { in: userIds }, status: ReportStatus.RESOLVED },
    _count: { _all: true },
  });

  return new Map(groups.map((group) => [group.targetUserId as string, group._count._all]));
}

/*
 * Decidida (resolvida ou descartada), quem denunciou recebe um e-mail, uma
 * vez só: o updateMany marca a denúncia antes de enviar, então salvar de
 * novo ou trocar o status depois não repete o aviso. Bug só avisa quando
 * resolvido (descartado não manda nada).
 */
export async function notifyReporter(reportId: number) {
  const claimed = await prisma.report.updateMany({
    where: { id: reportId, status: { not: ReportStatus.OPEN }, reporterNotifiedAt: null },
    data: { reporterNotifiedAt: new Date() },
  });

  if (claimed.count === 0) return;

  const report = await prisma.report.findUnique({
    where: { id: reportId },
    select: { kind: true, status: true, reporterName: true, reporterEmail: true },
  });

  if (report?.kind === ReportKind.BUG) {
    if (report.status === ReportStatus.RESOLVED) {
      sendEmailLater(bugFixedEmail(report.reporterEmail, report.reporterName));
    }
  } else if (report) {
    sendEmailLater(
      reportDecisionEmail(report.reporterEmail, report.reporterName, report.status === ReportStatus.RESOLVED),
    );
  }
}
