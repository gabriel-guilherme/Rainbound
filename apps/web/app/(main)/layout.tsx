import { Suspense } from "react";

import Navbar, { type NavbarAccount } from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import ThemeSync from "@/components/layout/ThemeSync";
import AccessPing from "@/components/legal/AccessPing";
import TermsNotice from "@/components/legal/TermsNotice";
import ReadingTracker from "@/components/reading-streak/ReadingTracker";
import TutorialHost from "@/components/tutorial/TutorialHost";
import { getCurrentUser, isApproved } from "@/lib/auth/session";
import { LEGAL_VERSION } from "@rainbound/core/legal/info";
import type { Appearance } from "@rainbound/core/preferences/rules";
import type { TutorialId } from "@rainbound/core/tutorials/rules";
import type { getAccountSummary } from "@rainbound/core/pages/server/account";

import { apiRequest } from "@/lib/api/server";

export default async function MainLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const user = await getCurrentUser();

  let account: NavbarAccount | null = null;
  let appearance: Appearance | null = null;
  let termsVersion: string | null | undefined;
  let seenTutorials: TutorialId[] | null = null;
  let tutorialIntroSeen = false;

  if (isApproved(user)) {
    const summary = await apiRequest<Awaited<ReturnType<typeof getAccountSummary>>>("/v1/me/account");

    appearance = summary.preferences.appearance;
    seenTutorials = summary.preferences.seenTutorials;
    tutorialIntroSeen = summary.preferences.tutorialIntroSeen;
    termsVersion = summary.termsVersion;

    account = {
      username: user.username,
      name: summary.name,
      profileUsername: summary.profileUsername,
      avatar: summary.avatar,
      isAdmin: summary.isAdmin,
      adminPending: summary.adminPending,
      unreadNotifications: summary.unreadNotifications,
      needsEmail: !user.emailVerified,
    };
  }

  return (
    /*
     * overflow-x-clip: nada alarga a página para os lados (no celular, isso
     * arrastava o cabeçalho fixo para fora da tela). `clip`, e não
     * `hidden`, para não virar uma área de rolagem.
     */
    <div className="flex flex-col overflow-x-clip bg-page">
      <Navbar account={account} />

      {/*
        * O conteúdo ocupa no mínimo uma tela: o footer começa onde a
        * primeira tela termina, em toda página. `svh` (tela com a barra do
        * navegador do celular visível) para o footer não pular quando a
        * barra some ao rolar.
        */}
      <main className="min-h-svh">{children}</main>

      <Footer />

      {account && <ReadingTracker />}
      {account && <AccessPing />}
      {appearance && <ThemeSync appearance={appearance} />}
      {termsVersion !== undefined && termsVersion !== LEGAL_VERSION ? (
        <TermsNotice isUpdate={termsVersion !== null} />
      ) : (
        /* Tutoriais só depois do aviso dos Termos (os dois disputariam a tela). */
        seenTutorials && (
          <Suspense fallback={null}>
            <TutorialHost seen={seenTutorials} introSeen={tutorialIntroSeen} />
          </Suspense>
        )
      )}
    </div>
  );
}
