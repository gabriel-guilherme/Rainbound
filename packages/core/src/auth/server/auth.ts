import { betterAuth, type BetterAuthPlugin } from "better-auth";
import { APIError } from "better-auth/api";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { username } from "better-auth/plugins";

import { deleteStoredFiles, getStoredFiles, type StoredFiles } from "../../account/server/account";
import { recordAccess } from "../../legal/server/accessLog";
import { LEGAL_VERSION } from "../../legal/info";
import { MAX_DISPLAY_NAME_LENGTH, parseDisplayName } from "../../profile/rules";
import { sendEmail, sendEmailLater } from "../../common/server/email";
import { prisma } from "@rainbound/db";
import { runInBackground } from "../../common/server/runtime";
import { scheduleExploreStatsRefresh } from "../../works/server/stats";

import { PASSWORD_MIN_LENGTH, USERNAME_MAX_LENGTH, USERNAME_MIN_LENGTH } from "../rules";
import {
  confirmAccountEmail,
  confirmEmailChangeEmail,
  newAccessRequestEmail,
  resetPasswordEmail,
  verifyNewEmailEmail,
} from "./emails";

/*
 * Autenticação (Better Auth). Usuários, sessões e senhas ficam no próprio
 * banco (modelos User, Session, Account, Verification e RateLimit do
 * schema.prisma): no dev, o Postgres do Docker; em produção, o Supabase.
 *
 * Cadastro aberto com aprovação: toda conta nasce PENDING e só usa a
 * estante depois que o admin aprova (/admin). A conta com o
 * e-mail de ADMIN_EMAIL já nasce aprovada e como admin.
 *
 * E-mails (services/email.ts): confirmar o e-mail do cadastro,
 * redefinir a senha, confirmar a troca de e-mail e avisar o admin de um
 * pedido novo (depois da confirmação). Saem depois da resposta
 * (`backgroundTasks`), para não atrasar nem revelar se a conta existe.
 *
 * Montada pela API (apps/api/src/auth.ts), que acrescenta o `bearer`
 * (token para o app mobile). O site usa só o tipo, no cliente do login.
 */

/* Links dos e-mails (redefinir senha, confirmar e-mail) valem 1 hora. */
const EMAIL_LINK_SECONDS = 60 * 60;

/*
 * Arquivos de quem está excluindo a conta: lidos antes de apagar o usuário
 * e removidos do R2/Cloudinary depois (a cascata do banco não alcança o
 * armazenamento).
 */
const pendingDeletions = new Map<string, StoredFiles>();


function isAdminEmail(email: string) {
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();

  return Boolean(adminEmail) && email.trim().toLowerCase() === adminEmail;
}

/*
 * `trustedOrigins`: origens aceitas além do site, como o rainbound:// do app
 * (cabeçalho expo-origin).
 */
export function createAuth<Plugins extends BetterAuthPlugin[]>(
  extraPlugins: Plugins,
  { trustedOrigins = [] }: { trustedOrigins?: string[] } = {},
) {
  return betterAuth({
    trustedOrigins,
    database: prismaAdapter(prisma, { provider: "postgresql" }),

    emailAndPassword: {
      enabled: true,
      minPasswordLength: PASSWORD_MIN_LENGTH,
      /* Contas antigas não têm e-mail confirmado: entrar não exige. */
      requireEmailVerification: false,
      autoSignIn: true,
      resetPasswordTokenExpiresIn: EMAIL_LINK_SECONDS,
      /* Quem redefine pela senha esquecida sai de todos os aparelhos. */
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: async ({ user, url }) => {
        await sendEmail(resetPasswordEmail(user.email, user.name, url));
      },
    },

    /*
     * Confirmar o e-mail: no cadastro (o admin só aprova pedido confirmado),
     * pelo aviso de quem tem conta sem confirmar e na troca de e-mail (o
     * link vai para o endereço novo). O texto muda conforme a rota que pediu.
     */
    emailVerification: {
      expiresIn: EMAIL_LINK_SECONDS,
      sendOnSignUp: true,
      autoSignInAfterVerification: true,
      sendVerificationEmail: async ({ user, url }, request) => {
        const path = request ? new URL(request.url).pathname : "";
        const isEmailChange = path.endsWith("/change-email") || path.endsWith("/verify-email");

        await sendEmail(
          isEmailChange
            ? verifyNewEmailEmail(user.email, user.name, url)
            : confirmAccountEmail(user.email, user.name, url),
        );
      },
      /* Pedido novo só chega ao admin depois de o e-mail ser confirmado. */
      afterEmailVerification: async (user) => {
        const account = user as { status?: string; username?: string | null };

        if (account.status !== "PENDING" || isAdminEmail(user.email)) return;

        const adminEmail = process.env.ADMIN_EMAIL?.trim();

        if (adminEmail) sendEmailLater(newAccessRequestEmail(adminEmail, account.username ?? user.name, user.email));
      },
    },

    user: {
      /*
       * Campos do app. `input: false`: ninguém define pelo cadastro ou pela
       * edição de perfil; só o servidor (hook abaixo e aprovação do admin).
       */
      additionalFields: {
        status: { type: "string", input: false, defaultValue: "PENDING" },
        role: { type: "string", input: false, defaultValue: "USER" },
        /*
         * Termos aceitos no cadastro: o formulário manda a versão que a
         * pessoa viu; o hook abaixo recusa outra e anota a data.
         */
        termsVersion: { type: "string", input: true, required: false },
        termsAcceptedAt: { type: "date", input: false, required: false },
      },

      /*
       * Trocar o e-mail (Configurações). Com o e-mail atual confirmado, ele
       * autoriza primeiro; depois (ou direto, se nunca foi confirmado) o
       * endereço novo confirma. Só então o e-mail muda.
       */
      changeEmail: {
        enabled: true,
        sendChangeEmailConfirmation: async ({ user, newEmail, url }) => {
          await sendEmail(confirmEmailChangeEmail(user.email, user.name, newEmail, url));
        },
      },

      /* Excluir a conta (Configurações → Seus dados), pedindo a senha. */
      deleteUser: {
        enabled: true,
        beforeDelete: async (user) => {
          if (isAdminEmail(user.email) || (user as { role?: string }).role === "ADMIN") {
            throw new APIError("BAD_REQUEST", {
              message: "A conta do administrador não pode ser excluída por aqui.",
              code: "ADMIN_CANNOT_DELETE",
            });
          }

          pendingDeletions.set(user.id, await getStoredFiles(user.id));
        },
        afterDelete: async (user) => {
          const files = pendingDeletions.get(user.id);

          pendingDeletions.delete(user.id);
          if (files) runInBackground(() => deleteStoredFiles(files));
          scheduleExploreStatsRefresh();
        },
      },
    },

    /*
     * Limite de tentativas no banco: na Vercel cada requisição pode cair numa
     * instância diferente. Login e cadastro ficam mais restritos.
     */
    rateLimit: {
      enabled: true,
      storage: "database",
      customRules: {
        "/sign-in/email": { window: 60, max: 5 },
        "/sign-in/username": { window: 60, max: 5 },
        "/sign-up/email": { window: 60 * 10, max: 3 },
        "/request-password-reset": { window: 60 * 10, max: 3 },
        "/change-email": { window: 60 * 10, max: 3 },
        "/send-verification-email": { window: 60 * 10, max: 3 },
        "/change-password": { window: 60, max: 5 },
        "/delete-user": { window: 60, max: 5 },
      },
    },

    /* Envio de e-mail e limpeza depois da resposta (runtime.ts). */
    advanced: {
      backgroundTasks: { handler: (promise) => runInBackground(() => promise) },
      /*
       * IP do limite de tentativas e das sessões: só o cabeçalho que a API
       * grava depois de conferir de onde o pedido veio (apps/api/src/http/clientIp.ts).
       */
      ipAddress: { ipAddressHeaders: ["x-client-ip"] },
    },

    databaseHooks: {
      user: {
        create: {
          /*
           * Nome de exibição: mesmas regras das Configurações; vazio ou
           * inválido vira o nome de usuário. Sem aceitar os Termos (versão
           * atual), não cria. Conta do admin nasce aprovada.
           */
          before: async (user) => {
            if ((user as { termsVersion?: string | null }).termsVersion !== LEGAL_VERSION) {
              throw new APIError("BAD_REQUEST", {
                message: "Para criar a conta, confirme a idade e aceite os Termos e a Política de Privacidade.",
                code: "TERMS_NOT_ACCEPTED",
              });
            }

            const handle = user as { displayUsername?: string | null; username?: string | null };
            const fallback = handle.displayUsername || handle.username || user.name;
            const name = parseDisplayName(user.name) || fallback.slice(0, MAX_DISPLAY_NAME_LENGTH);

            return {
              data: isAdminEmail(user.email)
                ? { ...user, name, termsAcceptedAt: new Date(), status: "APPROVED", role: "ADMIN" }
                : { ...user, name, termsAcceptedAt: new Date() },
            };
          },
          /*
           * Conta do admin: os livros de antes da autenticação (sem dono)
           * passam para ele. O aviso de pedido novo sai depois da confirmação
           * do e-mail (emailVerification.afterEmailVerification).
           */
          after: async (user) => {
            if (!isAdminEmail(user.email)) return;

            await prisma.book.updateMany({
              where: { userId: null },
              data: { userId: user.id },
            });
          },
        },
      },
      /* Cada login vira um registro de acesso (Marco Civil, legal/accessLog.ts). */
      session: {
        create: {
          after: async (session) => {
            runInBackground(() =>
              recordAccess(session).catch((error) => {
                console.error("[acesso] Falha ao registrar:", error);
              }),
            );
          },
        },
      },
    },

    plugins: [
      username({
        minUsernameLength: USERNAME_MIN_LENGTH,
        maxUsernameLength: USERNAME_MAX_LENGTH,
        /* Letras sem acento, números e _ (guardado em minúsculas). */
        usernameValidator: (value) => /^[a-zA-Z0-9_]+$/.test(value),
      }),
      /* Os de quem monta (a API: bearer). */
      ...extraPlugins,
    ],
  });
}

