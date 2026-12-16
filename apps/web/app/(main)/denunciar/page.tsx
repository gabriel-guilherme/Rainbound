import type { Metadata } from "next";
import Link from "next/link";

import ReportForm from "@/components/reports/ReportForm";
import { getCurrentUser } from "@/lib/auth/session";
import { LEGAL_CONTACT_EMAIL } from "@rainbound/core/legal/info";
import { MAX_REPORT_URL } from "@rainbound/core/reports/rules";

export const metadata: Metadata = { title: "Denunciar — Rainbound" };

/*
 * Canal de denúncia (Termos, item 6): aberto a visitantes. `?url=` já
 * preenche o endereço do conteúdo.
 */
export default async function ReportPage({ searchParams }: { searchParams: Promise<{ url?: string | string[] }> }) {
  const [user, { url }] = await Promise.all([getCurrentUser(), searchParams]);
  const initialUrl = typeof url === "string" ? url.slice(0, MAX_REPORT_URL) : "";

  return (
    <div className="mx-auto max-w-2xl px-5 pt-32 pb-24">
      <p className="eyebrow text-sm text-danger">Rainbound</p>
      <h1 className="title-shelf mt-3 text-5xl text-contrast sm:text-6xl">Denunciar</h1>
      <p className="mt-5 font-reading text-lg leading-relaxed text-contrast/75">
        Viu algo que viola direitos autorais, os <Link href="/termos" className="text-danger underline-offset-4 hover:underline">Termos de Uso</Link> ou
        a lei? Conte aqui. Toda denúncia é analisada. Se preferir, escreva para {LEGAL_CONTACT_EMAIL}.
      </p>

      <div className="mt-10">
        <ReportForm account={user?.username ?? null} initialUrl={initialUrl} />
      </div>
    </div>
  );
}
