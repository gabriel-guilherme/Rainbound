import { prisma } from "@rainbound/db";
import { AccountStatus, Role } from "@rainbound/db/enums";

import { countUnread } from "../../notifications/server/notifications";
import { parseUserPreferences } from "../../preferences/rules";
import { getAvatar } from "../../profile/avatar";
import { countPendingReports } from "../../reports/server/reports";

/*
 * Cabeçalho da conta (menu do avatar em todas as páginas): nome, avatar,
 * preferências que mudam a tela, versão dos Termos aceita, notificações não
 * lidas e, para o admin, o que espera na administração.
 */
export async function getAccountSummary(user: { id: string; username: string; role: Role }) {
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
    isAdmin ? prisma.user.count({ where: { status: AccountStatus.PENDING } }) : 0,
    isAdmin ? countPendingReports() : 0,
    countUnread(user.id),
  ]);

  return {
    name: profile?.name || user.username,
    profileUsername: profile?.username ?? null,
    avatar: getAvatar(profile ?? { id: user.id, name: user.username, avatarColor: null, avatarLetter: null }),
    preferences: parseUserPreferences(profile?.preferences),
    termsVersion: profile?.termsVersion ?? null,
    isAdmin,
    adminPending: pendingRequests + openReports,
    unreadNotifications,
  };
}
