import { z } from "zod";

import { buildAccountExport } from "@rainbound/core/account/server/account";
import { recordDailyAccess } from "@rainbound/core/legal/server/accessLog";
import { acceptTerms } from "@rainbound/core/legal/server/commands";
import {
  answerTutorialIntro,
  dismissWidgetNews,
  markTutorialSeen,
  saveAppearance,
  saveEnabledTutorials,
  saveLibraryPreferences,
  saveReaderPreferences,
} from "@rainbound/core/preferences/server/commands";
import { getUserPreferences } from "@rainbound/core/preferences/server/preferences";
import {
  resetProfileLayout,
  saveProfileLayout,
  updateAvatar,
  updateBio,
  updateDisplayName,
  updateProfileVisibility,
  updateUsername,
} from "@rainbound/core/profile/server/commands";
import { setFollowing } from "@rainbound/core/social/server/commands";
import { submitBugReport, submitComplaint } from "@rainbound/core/reports/server/commands";
import type { DashboardLayout } from "@rainbound/core/widgets/dashboardLayout";

import { endpoint } from "../http/endpoint";
import { rule } from "../http/errors";
import { createRouter } from "../http/openapi";

export const accountRoutes = createRouter();
const profile = ["Perfil"];
const prefs = ["Preferências"];
const account = ["Conta"];
const reports = ["Denúncias"];

const value = z.object({ value: z.unknown() }).meta({ id: "ValueInput" });

const profileCommands = [
  ["/me/avatar", "Cor e letra do avatar", (id: string, v: unknown) => updateAvatar(id, v as { color: unknown; letter: unknown })],
  ["/me/bio", "Bio do perfil", updateBio],
  ["/me/display-name", "Nome exibido", updateDisplayName],
  ["/me/visibility", "Perfil público ou privado (value: boolean)", updateProfileVisibility],
  ["/me/username", "Nome de usuário (devolve o novo)", updateUsername],
] as const;

for (const [path, summary, run] of profileCommands) {
  endpoint(accountRoutes, {
    method: "put",
    path,
    tags: profile,
    summary,
    body: value,
    response: z.unknown(),
    handler: async ({ user, body }) => rule(await run(user.id, body.value)),
  });
}

endpoint(accountRoutes, {
  method: "put",
  path: "/follows",
  tags: profile,
  summary: "Segue ou deixa de seguir alguém",
  body: z.object({ userId: z.string(), follow: z.boolean() }).meta({ id: "FollowInput" }),
  response: z.unknown(),
  handler: async ({ user, body }) => rule(await setFollowing(user.id, body)),
});

endpoint(accountRoutes, {
  method: "put",
  path: "/me/profile-layout",
  tags: profile,
  summary: "Arrumação dos widgets do perfil",
  body: value,
  handler: ({ user, body }) => saveProfileLayout(user.id, body.value as DashboardLayout),
});

endpoint(accountRoutes, {
  method: "delete",
  path: "/me/profile-layout",
  tags: profile,
  summary: "Volta os widgets do perfil ao padrão",
  handler: ({ user }) => resetProfileLayout(user.id),
});

endpoint(accountRoutes, {
  method: "get",
  path: "/me/preferences",
  tags: prefs,
  summary: "Preferências da conta (leitor, estante, aparência, tutoriais...)",
  response: z.unknown(),
  handler: ({ user }) => getUserPreferences(user.id),
});

const preferenceCommands = [
  ["/me/preferences/reader", "Preferências do leitor", saveReaderPreferences],
  ["/me/preferences/library", "Preferências da estante (parcial)", saveLibraryPreferences],
  ["/me/preferences/widget-news", "Dispensa o aviso de widgets novos (value: id)", dismissWidgetNews],
  ["/me/preferences/tutorial-seen", "Marca um tutorial como visto (value: id)", markTutorialSeen],
  ["/me/preferences/tutorial-intro", "Responde o aviso dos tutoriais (value: false ignora todos)", answerTutorialIntro],
  ["/me/preferences/tutorials", "Tutoriais ligados (value: ids)", saveEnabledTutorials],
  ["/me/preferences/appearance", "Tema do site", saveAppearance],
] as const;

for (const [path, summary, run] of preferenceCommands) {
  endpoint(accountRoutes, {
    method: "put",
    path,
    tags: prefs,
    summary,
    body: value,
    handler: ({ user, body }) => run(user.id, body.value),
  });
}

endpoint(accountRoutes, {
  method: "post",
  path: "/me/terms",
  tags: account,
  summary: "Aceita a versão atual dos Termos e da Política de Privacidade",
  handler: ({ user }) => acceptTerms(user.id),
});

endpoint(accountRoutes, {
  method: "post",
  path: "/me/access",
  tags: account,
  summary: "Registro de acesso do dia (Marco Civil)",
  handler: ({ user, c }) =>
    recordDailyAccess({
      userId: user.id,
      ipAddress: c.get("clientIp"),
      userAgent: c.req.header("user-agent") ?? null,
    }),
});

endpoint(accountRoutes, {
  method: "get",
  path: "/me/export",
  tags: account,
  summary: "Todos os dados da conta (JSON)",
  access: "user",
  response: z.unknown(),
  handler: ({ user }) => buildAccountExport(user.id),
});

endpoint(accountRoutes, {
  method: "post",
  path: "/reports",
  tags: reports,
  summary: "Denúncia (direitos autorais, abuso...); aberta a visitantes",
  access: "optional",
  body: z.record(z.string(), z.unknown()).meta({ id: "ComplaintInput" }),
  response: z.unknown(),
  handler: async ({ user, body, c }) =>
    rule(
      await submitComplaint(
        user ? { id: user.id, username: user.username, email: user.email } : null,
        body,
        c.get("clientIp"),
      ),
    ),
});

endpoint(accountRoutes, {
  method: "post",
  path: "/bug-reports",
  tags: reports,
  summary: "Relato de bug",
  body: z.record(z.string(), z.unknown()).meta({ id: "BugReportInput" }),
  response: z.unknown(),
  handler: async ({ user, body, c }) =>
    rule(await submitBugReport({ id: user.id, username: user.username, email: user.email }, body, c.get("clientIp"))),
});
