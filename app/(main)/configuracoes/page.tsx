import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import NotificationBadge from "@/components/common/NotificationBadge";
import AvatarEditButton from "@/components/profile/AvatarEditButton";
import AppearanceSettings from "@/components/settings/AppearanceSettings";
import DeleteAccountDialog from "@/components/settings/DeleteAccountDialog";
import DisplayNameForm from "@/components/settings/DisplayNameForm";
import EmailForm from "@/components/settings/EmailForm";
import LibrarySettings from "@/components/settings/LibrarySettings";
import PasswordForm from "@/components/settings/PasswordForm";
import PrivacySettings from "@/components/settings/PrivacySettings";
import ReaderSettings from "@/components/settings/ReaderSettings";
import SettingsRow from "@/components/settings/SettingsRow";
import SettingsSection from "@/components/settings/SettingsSection";
import TutorialSettings from "@/components/settings/TutorialSettings";
import UsernameForm from "@/components/settings/UsernameForm";
import { describeLinkError } from "@/lib/auth/errors";
import { requireApprovedUser } from "@/lib/auth/session";
import { Role } from "@/generated/prisma/enums";
import { DEFAULT_READER_PREFERENCES, parseUserPreferences } from "@/lib/preferences/rules";
import { getAvatar } from "@/lib/profile/avatar";
import { prisma } from "@/lib/services/prisma";

export const metadata: Metadata = { title: "Configurações" };

/* Abas da página (`?aba=`); sem ela, Conta. */
const SETTINGS_TABS = [
  { id: "conta", label: "Conta" },
  { id: "perfil", label: "Perfil e privacidade" },
  { id: "aparencia", label: "Aparência" },
  { id: "leitor", label: "Leitor" },
  { id: "estante", label: "Estante" },
  { id: "tutoriais", label: "Tutoriais" },
  { id: "dados", label: "Seus dados" },
] as const;

type SettingsTab = (typeof SETTINGS_TABS)[number]["id"];

/*
 * Configurações da conta (/configuracoes), abertas pelo menu do avatar:
 * conta (avatar, nome de exibição, nome de usuário, e-mail e senha), perfil e privacidade,
 * aparência (tema claro ou escuro do site),
 * as preferências do leitor e da estante (as mesmas que se mudam no
 * próprio leitor e na barra da estante), os tutoriais (religar) e os
 * dados da conta (baixar tudo, excluir a conta).
 */
export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ aba?: string | string[]; email?: string; error?: string }>;
}) {
  const { id: userId, role } = await requireApprovedUser();
  const { aba, email: emailLink, error: linkError } = await searchParams;
  const tab: SettingsTab = SETTINGS_TABS.find((item) => item.id === aba)?.id ?? "conta";

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      email: true,
      emailVerified: true,
      username: true,
      displayUsername: true,
      avatarColor: true,
      avatarLetter: true,
      isProfilePublic: true,
      preferences: true,
    },
  });

  if (!user) notFound();

  const username = user.displayUsername ?? user.username ?? "";
  const preferences = parseUserPreferences(user.preferences);

  /* Volta do link de troca de e-mail (?email=confirmado), da confirmação (?email=verificado) ou ?error= se não valeu. */
  const emailNotice =
    tab !== "conta" || (!emailLink && !linkError)
      ? null
      : linkError
        ? { text: describeLinkError(linkError), error: true }
        : emailLink === "verificado"
          ? { text: "E-mail confirmado.", error: false }
          : {
            text: "Link confirmado. Se a troca terminou, o e-mail novo já aparece abaixo; se você autorizou pelo endereço antigo, falta clicar no link que chegou no novo.",
            error: false,
          };

  const bookCounts =
    tab === "dados"
      ? await prisma.book.aggregate({
          where: { userId },
          _count: { _all: true, filePath: true },
        })
      : null;

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 pb-16 pt-32 sm:pt-36">
      <h1 className="title-shelf text-6xl text-contrast sm:text-8xl">Configurações</h1>

      <div className="flex flex-wrap items-start gap-x-10 gap-y-6">
        {/* No celular, abas que rolam para o lado; a partir do md, menu lateral. */}
        <nav
          aria-label="Seções das configurações"
          className="scrollbar-none -mx-4 flex w-[calc(100%+2rem)] overflow-x-auto border-b border-contrast/10 px-4 md:mx-0 md:w-56 md:flex-none md:flex-col md:gap-0.5 md:overflow-visible md:border-0 md:px-0"
        >
          {SETTINGS_TABS.map((item) => {
            const isCurrent = item.id === tab;

            return (
              <Link
                key={item.id}
                href={`/configuracoes?aba=${item.id}`}
                scroll={false}
                aria-current={isCurrent ? "page" : undefined}
                className={[
                  "shrink-0 whitespace-nowrap px-3.5 py-3 text-sm transition-colors",
                  isCurrent
                    ? "font-semibold text-contrast shadow-[inset_0_-3px_0_var(--color-danger)] md:bg-primary md:shadow-[inset_3px_0_0_var(--color-danger)]"
                    : "text-contrast/75 hover:text-contrast md:hover:bg-primary/60",
                ].join(" ")}
              >
                {item.label}
                {item.id === "conta" && !user.emailVerified && (
                  <NotificationBadge label="Tem um aviso" className="ml-2 align-middle" />
                )}
              </Link>
            );
          })}
        </nav>

        {tab === "conta" && (
          <SettingsSection title="Conta" description="Como você entra no Rainbound e como os outros te encontram.">
            <div className="flex items-center gap-5 px-5 py-5 sm:px-6">
              <AvatarEditButton avatar={getAvatar(user)} size={88} />
              <div className="min-w-0">
                <p className="truncate text-lg font-semibold">{user.name}</p>
                <p className="text-sm text-contrast/70">Clique no avatar para trocar a cor e a letra.</p>
              </div>
            </div>

            <DisplayNameForm name={user.name} username={username} />

            <UsernameForm username={username} />

            {emailNotice && (
              <p
                role={emailNotice.error ? "alert" : "status"}
                className={`px-5 py-4 text-sm sm:px-6 ${emailNotice.error ? "text-danger" : "text-contrast/80"}`}
              >
                {emailNotice.text}
              </p>
            )}

            <EmailForm email={user.email} isVerified={user.emailVerified} />

            <PasswordForm />
          </SettingsSection>
        )}

        {tab === "perfil" && (
          <SettingsSection title="Perfil e privacidade" description="O que os outros veem no seu perfil.">
            <PrivacySettings isPublic={user.isProfilePublic} />

            <SettingsRow
              label="Bio"
              hint="Edite direto no seu perfil, em “Editar bio”."
            >
              {user.username && (
                <Link
                  href={`/u/${user.username}`}
                  className="btn-shelf btn-outline"
                >
                  Abrir perfil
                </Link>
              )}
            </SettingsRow>
          </SettingsSection>
        )}

        {tab === "aparencia" && (
          <SettingsSection
            title="Aparência"
            description="O tema do site todo. O leitor continua com os temas dele (Noite, Sépia e Claro), na aba Leitor."
          >
            <AppearanceSettings initial={preferences.appearance} />
          </SettingsSection>
        )}

        {tab === "leitor" && (
          <SettingsSection
            title="Leitor"
            description="Valem em todos os aparelhos. Também dá para mudar pelo painel do próprio leitor."
          >
            <ReaderSettings initial={preferences.reader ?? DEFAULT_READER_PREFERENCES} />
          </SettingsSection>
        )}

        {tab === "estante" && (
          <SettingsSection
            title="Estante"
            description="Como a biblioteca abre. A barra de filtros da estante muda as mesmas escolhas."
          >
            <LibrarySettings initial={preferences.library} />
          </SettingsSection>
        )}

        {tab === "tutoriais" && (
          <SettingsSection
            title="Tutoriais"
            description="Cada parte do app tem um tutorial que abre na primeira visita. Ligue um para ele aparecer de novo na próxima vez que abrir a página."
          >
            <TutorialSettings seen={preferences.seenTutorials} />
          </SettingsSection>
        )}

        {tab === "dados" && bookCounts && (
          <SettingsSection title="Seus dados" description="Uma cópia de tudo o que o Rainbound guarda sobre você, ou o fim da conta.">
            <SettingsRow
              label="Baixar seus dados"
              hint="Um arquivo JSON com conta, livros, notas, progresso, marcadores, prateleiras, séries, sequência, quem você segue, curtidas e comentários. Os arquivos dos livros não entram."
            >
              <a
                href="/api/conta/exportar"
                download
                className="btn-shelf btn-outline"
              >
                Baixar JSON
              </a>
            </SettingsRow>

            <SettingsRow
              label="Excluir conta"
              hint={
                role === Role.ADMIN
                  ? "A conta do administrador não pode ser excluída por aqui."
                  : "Apaga a conta e tudo nela, inclusive os arquivos enviados. Não dá para desfazer."
              }
            >
              {role !== Role.ADMIN && (
                <DeleteAccountDialog bookCount={bookCounts._count._all} fileCount={bookCounts._count.filePath} />
              )}
            </SettingsRow>
          </SettingsSection>
        )}
      </div>
    </div>
  );
}
