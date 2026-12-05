import { betterAuth } from "better-auth";
import { APIError } from "better-auth/api";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";
import { username } from "better-auth/plugins";
import { after } from "next/server";

import { deleteStoredFiles, getStoredFiles, type StoredFiles } from "@/lib/account/server";
import { recordAccess } from "@/lib/legal/accessLog";
import { LEGAL_VERSION } from "@/lib/legal/info";
import { MAX_DISPLAY_NAME_LENGTH, parseDisplayName } from "@/lib/profile/rules";
import { sendEmail, sendEmailLater } from "@/lib/services/email";
import { prisma } from "@/lib/services/prisma";

import { PASSWORD_MIN_LENGTH, USERNAME_MAX_LENGTH, USERNAME_MIN_LENGTH } from "./rules";
import {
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
 * E-mails (lib/services/email.ts): redefinir a senha, confirmar a troca de
 * e-mail e avisar o admin de um pedido novo. Saem depois da resposta
 * (`backgroundTasks`), para não atrasar nem revelar se a conta existe.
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

export const auth = betterAuth({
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

  /* Usado na troca de e-mail: o link vai para o endereço novo. */
  emailVerification: {
    expiresIn: EMAIL_LINK_SECONDS,
    sendVerificationEmail: async ({ user, url }) => {
      await sendEmail(verifyNewEmailEmail(user.email, user.name, url));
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
        if (files) after(() => deleteStoredFiles(files));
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
      "/change-password": { window: 60, max: 5 },
      "/delete-user": { window: 60, max: 5 },
    },
  },

  /* Envio de e-mail e limpeza depois da resposta (na Vercel, com `after`). */
  advanced: {
    backgroundTasks: { handler: (promise) => after(() => promise) },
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
         * Pedido novo: avisa o admin por e-mail. Conta do admin: os livros
         * de antes da autenticação (sem dono) passam para ele.
         */
        after: async (user) => {
          if (!isAdminEmail(user.email)) {
            const adminEmail = process.env.ADMIN_EMAIL?.trim();
            const name = (user as { username?: string | null }).username ?? user.name;

            if (adminEmail) sendEmailLater(newAccessRequestEmail(adminEmail, name, user.email));
            return;
          }

          await prisma.book.updateMany({
            where: { userId: null },
            data: { userId: user.id },
          });
        },
      },
    },
    /* Cada login vira um registro de acesso (Marco Civil, lib/legal/accessLog.ts). */
    session: {
      create: {
        after: async (session) => {
          after(() =>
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
    /* Precisa ser o último: grava os cookies em Server Actions. */
    nextCookies(),
  ],
});
