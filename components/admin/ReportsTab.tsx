import { after } from "next/server";

import { ReportKind, ReportStatus } from "@/generated/prisma/enums";
import { prisma } from "@/lib/services/prisma";
import { countStrikes, markBugsSeen } from "@/lib/reports/server";
import { bugStatusLabel, REPORT_KIND_LABEL, REPORT_STATUS_LABEL } from "@/lib/reports/rules";

import BugReviewForm from "./BugReviewForm";
import ReportModeration from "./ReportModeration";
import ReportReviewForm from "./ReportReviewForm";

const dateFormatter = new Intl.DateTimeFormat("pt-BR", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

/*
 * Aba "Denúncias e bugs" do admin: abertas primeiro, depois as últimas
 * decididas. Bugs têm só anotação e "resolvido" (sem conta responsável) e
 * passam de "Não visto" a "Visto" depois de aparecerem aqui uma vez.
 */
export default async function ReportsTab() {
  const select = {
    id: true,
    kind: true,
    status: true,
    url: true,
    description: true,
    reporterName: true,
    reporterEmail: true,
    isRightsHolder: true,
    adminNote: true,
    createdAt: true,
    resolvedAt: true,
    reporterNotifiedAt: true,
    seenAt: true,
    reporter: { select: { username: true } },
    targetUser: { select: { id: true, username: true } },
  } as const;

  const [open, decided] = await Promise.all([
    prisma.report.findMany({ where: { status: ReportStatus.OPEN }, orderBy: { createdAt: "asc" }, select }),
    prisma.report.findMany({
      where: { status: { not: ReportStatus.OPEN } },
      orderBy: { resolvedAt: "desc" },
      take: 30,
      select,
    }),
  ]);

  const targets = [...open, ...decided].flatMap((report) => (report.targetUser ? [report.targetUser.id] : []));
  const strikes = await countStrikes([...new Set(targets)]);

  /* Depois da resposta: nesta visita eles ainda aparecem como "Não visto". */
  const unseenBugs = open.filter((report) => report.kind === ReportKind.BUG && !report.seenAt).map((report) => report.id);
  after(() => markBugsSeen(unseenBugs));

  const sections = [
    { id: "open", title: `Abertas (${open.length})`, reports: open, empty: "Nenhuma denúncia aberta." },
    { id: "decided", title: "Já decididas", reports: decided, empty: null },
  ];

  return (
    <>
      {sections.map((section) =>
        section.reports.length === 0 && !section.empty ? null : (
          <section key={section.id} aria-labelledby={`reports-${section.id}`} className="mt-10">
            <h2
              id={`reports-${section.id}`}
              className={`text-sm eyebrow ${section.id === "open" ? "text-danger" : "text-contrast/50"}`}
            >
              {section.title}
            </h2>

            {section.reports.length === 0 ? (
              <p className="mt-4 text-contrast/60">{section.empty}</p>
            ) : (
              <ul className="mt-4 flex flex-col gap-4">
                {section.reports.map((report) => {
                  const strikeCount = report.targetUser ? strikes.get(report.targetUser.id) ?? 0 : 0;
                  const isBug = report.kind === ReportKind.BUG;
                  const isNewBug = isBug && report.status === ReportStatus.OPEN && !report.seenAt;

                  return (
                    <li
                      key={report.id}
                      className={`border-l-[6px] bg-primary px-4 py-4 ${
                        report.status !== ReportStatus.OPEN
                          ? "border-contrast/20"
                          : isBug && !isNewBug
                            ? "border-interaction"
                            : "border-danger"
                      }`}
                    >
                      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                        <p className="font-medium text-contrast">
                          {REPORT_KIND_LABEL[report.kind]}
                          {report.isRightsHolder && (
                            <span className="ml-2 text-xs font-normal text-contrast/60">declarou ser o titular</span>
                          )}
                        </p>
                        <p className="text-xs text-contrast/50">
                          {dateFormatter.format(report.createdAt)}
                          {isBug
                            ? ` · ${bugStatusLabel(report)}`
                            : report.status !== ReportStatus.OPEN && ` · ${REPORT_STATUS_LABEL[report.status]}`}
                        </p>
                      </div>

                      <p className="mt-1 text-sm text-contrast/60">
                        {report.reporter ? `@${report.reporter.username}` : report.reporterName} · {report.reporterEmail}
                        {report.reporterNotifiedAt && ` · avisado da decisão em ${dateFormatter.format(report.reporterNotifiedAt)}`}
                      </p>

                      {report.url && (
                        <p className="mt-2 truncate text-sm">
                          <a href={report.url} target="_blank" rel="noreferrer noopener" className="text-danger underline-offset-4 hover:underline">
                            {report.url}
                          </a>
                        </p>
                      )}

                      <p className="mt-2 whitespace-pre-line text-contrast/85">{report.description}</p>

                      {report.targetUser && (
                        <p className="mt-2 text-sm text-contrast/70">
                          Responsável: @{report.targetUser.username} · {strikeCount}{" "}
                          {strikeCount === 1 ? "denúncia resolvida" : "denúncias resolvidas"}
                        </p>
                      )}

                      {isBug ? (
                        <BugReviewForm
                          key={`${report.status}:${report.adminNote ?? ""}`}
                          reportId={report.id}
                          notified={report.reporterNotifiedAt !== null}
                          status={report.status}
                          adminNote={report.adminNote}
                        />
                      ) : (
                        <>
                          <ReportModeration reportId={report.id} url={report.url} target={report.targetUser} />

                          {/* key: remonta quando uma remoção acrescenta linhas à anotação. */}
                          <ReportReviewForm
                            key={report.adminNote ?? ""}
                            reportId={report.id}
                            notified={report.reporterNotifiedAt !== null}
                            status={report.status}
                            target={report.targetUser?.username ?? null}
                            adminNote={report.adminNote}
                          />
                        </>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        ),
      )}
    </>
  );
}
