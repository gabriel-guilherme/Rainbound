import { Suspense } from "react";

import Navbar, { type NavbarAccount } from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import ThemeSync from "@/components/layout/ThemeSync";
import AccessPing from "@/components/legal/AccessPing";
import TermsNotice from "@/components/legal/TermsNotice";
import ReadingTracker from "@/components/reading-streak/ReadingTracker";
import TutorialHost from "@/components/tutorial/TutorialHost";
import { AccountStatus, Role } from "@/generated/prisma/enums";
import { prisma } from "@/lib/services/prisma";
import { getCurrentUser, isApproved } from "@/lib/auth/session";
import { LEGAL_VERSION } from "@/lib/legal/info";
import { countUnread } from "@/lib/notifications/server";
import { parseUserPreferences, type Appearance } from "@/lib/preferences/rules";
import type { TutorialId } from "@/lib/tutorials/rules";
import { getAvatar } from "@/lib/profile/avatar";
import { countPendingReports } from "@/lib/reports/server";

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
    const isAdmin = user.role === Role.ADMIN;

    const [profile, pendingRequests, openReports, unreadNotifications] = await Promise.all([
      prisma.user.findUnique({
        where: { id: user.id },
        select: {
          id: true,
          name: true,
          username: true,
          avatarColor: true,
          avatarLetter: true,
          preferences: true,
          termsVersion: true,
        },
      }),
      /* Aviso do que espera na administração (pedidos, denúncias abertas e bugs não vistos), só para o admin. */
      isAdmin ? prisma.user.count({ where: { status: AccountStatus.PENDING } }) : 0,
      isAdmin ? countPendingReports() : 0,
      countUnread(user.id),
    ]);

    const preferences = parseUserPreferences(profile?.preferences);

    appearance = preferences.appearance;
    seenTutorials = preferences.seenTutorials;
    tutorialIntroSeen = preferences.tutorialIntroSeen;
    termsVersion = profile?.termsVersion ?? null;

    account = {
      username: user.username,
      name: profile?.name || user.username,
      profileUsername: profile?.username ?? null,
      avatar: getAvatar(
        profile ?? { id: user.id, name: user.username, avatarColor: null, avatarLetter: null },
      ),
      isAdmin,
      adminPending: pendingRequests + openReports,
      unreadNotifications,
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
