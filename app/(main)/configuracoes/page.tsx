import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import AvatarEditButton from "@/components/profile/AvatarEditButton";
import LibrarySettings from "@/components/settings/LibrarySettings";
import PrivacySettings from "@/components/settings/PrivacySettings";
import ReaderSettings from "@/components/settings/ReaderSettings";
import SettingsRow from "@/components/settings/SettingsRow";
import SettingsSection from "@/components/settings/SettingsSection";
import UsernameForm from "@/components/settings/UsernameForm";
import { requireApprovedUser } from "@/lib/auth/session";
import { DEFAULT_READER_PREFERENCES, parseUserPreferences } from "@/lib/preferences/rules";
import { getAvatar } from "@/lib/profile/avatar";
import { prisma } from "@/lib/services/prisma";

export const metadata: Metadata = { title: "Configurações" };

/* Abas da página (`?aba=`); sem ela, Conta. */
const SETTINGS_TABS = [
  { id: "conta", label: "Conta" },
  { id: "perfil", label: "Perfil e privacidade" },
  { id: "leitor", label: "Leitor" },
  { id: "estante", label: "Estante" },
] as const;

type SettingsTab = (typeof SETTINGS_TABS)[number]["id"];

/*
 * Configurações da conta (/configuracoes), abertas pelo menu do avatar:
 * conta (avatar, nome de usuário; e-mail e senha depois), perfil e
 * privacidade, e as preferências do leitor e da estante (as mesmas que se
 * mudam no próprio leitor e na barra da estante).
 */
export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ aba?: string | string[] }>;
}) {
  const { id: userId } = await requireApprovedUser();
  const { aba } = await searchParams;
  const tab: SettingsTab = SETTINGS_TABS.find((item) => item.id === aba)?.id ?? "conta";

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      email: true,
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

            <UsernameForm username={username} />

            <SettingsRow label="E-mail" hint={user.email}>
              <span className="text-xs text-contrast/60">Troca em breve</span>
            </SettingsRow>

            <SettingsRow label="Senha" hint="Por enquanto, quem redefine é o administrador.">
              <span className="text-xs text-contrast/60">Troca em breve</span>
            </SettingsRow>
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
                  className="btn-shelf text-contrast ring-2 ring-inset ring-secondary hover:bg-secondary"
                >
                  Abrir perfil
                </Link>
              )}
            </SettingsRow>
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
      </div>
    </div>
  );
}
