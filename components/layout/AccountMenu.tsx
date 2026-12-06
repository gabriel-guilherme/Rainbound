"use client";

import { Inbox, LogOut, Settings, UserRound } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import NotificationBadge from "@/components/common/NotificationBadge";
import { useKeepInViewport } from "@/components/common/useKeepInViewport";
import Avatar from "@/components/profile/Avatar";
import { authClient } from "@/lib/auth/client";
import type { Avatar as AvatarData } from "@/lib/profile/avatar";

type AccountMenuProps = {
  displayName: string;
  profileUsername: string | null;
  avatar: AvatarData;
  pendingRequests: number | null;
  needsEmail: boolean;
};

const itemClass =
  "flex w-full cursor-pointer items-center gap-2.5 px-3 py-2.5 text-left text-sm text-contrast transition-colors hover:bg-secondary disabled:opacity-60";

/*
 * Avatar no canto da barra do topo. Abre um menu com o perfil, as
 * Configurações e "Sair" (o avatar se troca nas Configurações).
 */
export default function AccountMenu({
  displayName,
  profileUsername,
  avatar,
  pendingRequests,
  needsEmail,
}: AccountMenuProps) {
  const router = useRouter();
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
    await authClient.signOut();
    router.replace("/");
    router.refresh();
  }

  return (
    <div ref={menuRef} className="relative">
      <button
        type="button"
        onClick={() => setIsOpen((open) => !open)}
        aria-expanded={isOpen}
        aria-haspopup="menu"
        aria-label={[
          `Conta de ${displayName}`,
          pendingRequests ? `(${pendingRequests} pedidos de acesso esperando)` : "",
          needsEmail ? "(um aviso nas Configurações)" : "",
        ]
          .filter(Boolean)
          .join(" ")}
        title={displayName}
        className="relative flex size-10 cursor-pointer items-center justify-center transition-opacity hover:opacity-85"
      >
        <Avatar avatar={avatar} size={34} />
        {pendingRequests ? (
          <NotificationBadge count={pendingRequests} corner />
        ) : needsEmail ? (
          <NotificationBadge corner />
        ) : null}
      </button>

      {isOpen && (
        <div
          role="menu"
          ref={panelRef}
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

          {pendingRequests !== null && (
            <div className="border-t border-contrast/10 py-1">
              <Link role="menuitem" href="/admin" onClick={() => setIsOpen(false)} className={itemClass}>
                <Inbox size={16} aria-hidden="true" />
                Administração
                {pendingRequests > 0 && (
                  <span className="ml-auto bg-danger px-1.5 text-[11px] font-semibold tabular-nums text-primary">
                    {pendingRequests}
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
        </div>
      )}
    </div>
  );
}
