import type { Metadata } from "next";

import BugReportForm from "@/components/reports/BugReportForm";
import { requireApprovedUser } from "@/lib/auth/session";
import { MAX_REPORT_URL } from "@rainbound/core/reports/rules";

export const metadata: Metadata = { title: "Relatar um bug — Rainbound" };

/*
 * Relato de bug (menu da conta). `?url=` traz a página onde a pessoa
 * estava; o relato cai nas denúncias do admin como "Bug".
 */
export default async function BugReportPage({ searchParams }: { searchParams: Promise<{ url?: string | string[] }> }) {
  const [, { url }] = await Promise.all([requireApprovedUser(), searchParams]);
  const initialUrl = typeof url === "string" ? url.slice(0, MAX_REPORT_URL) : "";

  return (
    <div className="mx-auto max-w-2xl px-5 pt-32 pb-24">
      <p className="eyebrow text-sm text-danger">Rainbound</p>
      <h1 className="title-shelf mt-3 text-5xl text-contrast sm:text-6xl">Relatar um bug</h1>
      <p className="mt-5 font-reading text-lg leading-relaxed text-contrast/75">
        Algo não funcionou como deveria? Conte aqui. Quanto mais detalhes, mais fácil de consertar.
      </p>

      <div className="mt-10">
        <BugReportForm initialUrl={initialUrl} />
      </div>
    </div>
  );
}
