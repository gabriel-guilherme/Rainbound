"use client";

import { Bug, HardDriveDownload, Inbox, LogOut, Settings, UserRound } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import NotificationBadge from "@/components/common/NotificationBadge";
import { DROPDOWN_MOTION } from "@/components/common/dropdownMotion";
import { useKeepInViewport } from "@/components/common/useKeepInViewport";
import InstallAppMenuItem from "@/components/offline/InstallAppMenuItem";
import Avatar from "@/components/profile/Avatar";
import { signOutAndClearDevice } from "@/lib/auth/signOut";
import type { Avatar as AvatarData } from "@rainbound/core/profile/avatar";
import { OFFLINE_PATH } from "@rainbound/core/offline/rules";
import { bugReportHref } from "@rainbound/core/reports/rules";

type AccountMenuProps = {
  displayName: string;
  profileUsername: string | null;
  avatar: AvatarData;
  adminPending: number | null;
  needsEmail: boolean;
};

const itemClass =
  "flex w-full cursor-pointer items-center gap-2.5 px-3 py-2.5 text-left text-sm text-contrast transition-colors hover:bg-secondary disabled:opacity-60";

/*
 * Avatar no canto da barra do topo. Abre um menu com o perfil, as
 * Configurações, os livros baixados e "Instalar app" (lib/offline/),
 * "Relatar um bug" (levando a página atual) e "Sair" (o
 * avatar se troca nas Configurações). O menu cai do avatar ao abrir e
 * sobe ao fechar (DROPDOWN_MOTION).
 */
export default function AccountMenu({
  displayName,
  profileUsername,
  avatar,
  adminPending,
  needsEmail,
}: AccountMenuProps) {
  const router = useRouter();
  const pathname = usePathname();
  const menuRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);

  useKeepInViewport(panelRef, isOpen);

  useEffect(() => {
    if (!isOpen) return;

    function handlePointer(event: MouseEvent) {
      if (!menuRef.current?.contains(event.target as Node)) setIsOpen(false);
    }

    function handleKey(event: KeyboardEvent) {
      if (event.key === "Escape") setIsOpen(false);
    }

    document.addEventListener("mousedown", handlePointer);
    document.addEventListener("keydown", handleKey);

    return () => {
      document.removeEventListener("mousedown", handlePointer);
      document.removeEventListener("keydown", handleKey);
    };
  }, [isOpen]);

  async function signOut() {
    setIsSigningOut(true);

    if (!(await signOutAndClearDevice())) {
      setIsSigningOut(false);
      return;
    }

    router.replace("/");
    router.refresh();
  }

  return (
    <div ref={menuRef} data-tour="nav-account" className="relative">
      <button
        type="button"
        onClick={() => setIsOpen((open) => !open)}
        aria-expanded={isOpen}
        aria-haspopup="menu"
        aria-label={[
          `Conta de ${displayName}`,
          adminPending ? `(${adminPending} ${adminPending === 1 ? "item esperando" : "itens esperando"} na administração)` : "",
          needsEmail ? "(um aviso nas Configurações)" : "",
        ]
          .filter(Boolean)
          .join(" ")}
        title={displayName}
        className="relative flex size-10 cursor-pointer items-center justify-center transition-opacity hover:opacity-85"
      >
        <Avatar avatar={avatar} size={34} />
        {adminPending ? (
          <NotificationBadge count={adminPending} corner />
        ) : needsEmail ? (
          <NotificationBadge corner />
        ) : null}
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            role="menu"
            ref={panelRef}
            {...DROPDOWN_MOTION}
            className="absolute right-0 top-full z-10 mt-2 w-60 bg-primary shadow-hard ring-1 ring-contrast/10 max-w-[calc(100vw-1rem)]"
          >
            <div className="flex items-center gap-3 border-b border-contrast/10 px-3 py-3">
              <Avatar avatar={avatar} size={40} />
              <div className="min-w-0">
                <p className="truncate font-semibold">{displayName}</p>
                {profileUsername && (
                  <p className="truncate text-xs text-contrast/70">@{profileUsername}</p>
                )}
              </div>
            </div>

            {profileUsername && (
              <div className="py-1">
                <Link
                  role="menuitem"
                  href={`/u/${profileUsername}`}
                  onClick={() => setIsOpen(false)}
                  className={itemClass}
                >
                  <UserRound size={16} aria-hidden="true" />
                  Meu perfil
                </Link>
                <Link
                  role="menuitem"
                  href="/configuracoes"
                  onClick={() => setIsOpen(false)}
                  className={itemClass}
                >
                  <Settings size={16} aria-hidden="true" />
                  Configurações
                  {needsEmail && <NotificationBadge label="Tem um aviso" className="ml-auto" />}
                </Link>
              </div>
            )}

            <div className="border-t border-contrast/10 py-1">
              <Link
                role="menuitem"
                href={OFFLINE_PATH}
                onClick={() => setIsOpen(false)}
                className={itemClass}
              >
                <HardDriveDownload size={16} aria-hidden="true" />
                Livros no aparelho
              </Link>
              <InstallAppMenuItem className={itemClass} />
            </div>

            {profileUsername && (
              <div className="border-t border-contrast/10 py-1">
                <Link
                  role="menuitem"
                  href={bugReportHref(pathname)}
                  onClick={() => setIsOpen(false)}
                  className={itemClass}
                >
                  <Bug size={16} aria-hidden="true" />
                  Relatar um bug
                </Link>
              </div>
            )}

            {adminPending !== null && (
              <div className="border-t border-contrast/10 py-1">
                <Link role="menuitem" href="/admin" onClick={() => setIsOpen(false)} className={itemClass}>
                  <Inbox size={16} aria-hidden="true" />
                  Administração
                  {adminPending > 0 && (
                    <span className="ml-auto bg-danger px-1.5 text-[11px] font-semibold tabular-nums text-primary">
                      {adminPending}
                    </span>
                  )}
                </Link>
              </div>
            )}

            <div className="border-t border-contrast/10 py-1">
              <button
                type="button"
                role="menuitem"
                onClick={signOut}
                disabled={isSigningOut}
                className={itemClass}
              >
                <LogOut size={16} aria-hidden="true" />
                {isSigningOut ? "Saindo..." : "Sair"}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
