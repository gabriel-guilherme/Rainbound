"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CloudRainWind } from "lucide-react-motion";
import { Compass, Library, Plus, Users } from "lucide-react";
import { motion, useMotionValueEvent, useScroll } from "motion/react";
import { useEffect, useState } from "react";

import type { Avatar } from "@rainbound/core/profile/avatar";

import TabMark from "@/components/common/TabMark";
import NotificationBell from "@/components/notifications/NotificationBell";

import AccountMenu from "./AccountMenu";

/* Usuário aprovado logado (null: visitante, vê só a marca, o Explorar e "Entrar"). */
export type NavbarAccount = {
  username: string;
  name: string;
  profileUsername: string | null;
  avatar: Avatar;
  isAdmin: boolean;
  adminPending: number;
  unreadNotifications: number;
  /* E-mail sem confirmar: bolinha no avatar e nas Configurações. */
  needsEmail: boolean;
};

export default function Navbar({ account }: { account: NavbarAccount | null }) {
  const pathname = usePathname();

  const [isVisible, setIsVisible] = useState(true);

  const { scrollY } = useScroll();

  useMotionValueEvent(scrollY, "change", (current) => {
    const previous = scrollY.getPrevious() ?? 0;

    if (current <= 10) {
      setIsVisible(true);
      return;
    }

    if (current < previous) {
      setIsVisible(true);
    }

    if (current > previous) {
      setIsVisible(false);
    }
  });

  /* O que fica preso abaixo da barra sobe junto quando ela some (--nav-offset, base.css). */
  useEffect(() => {
    document.documentElement.toggleAttribute("data-nav-hidden", !isVisible);
  }, [isVisible]);

  useEffect(() => () => document.documentElement.removeAttribute("data-nav-hidden"), []);

  const isHomeRoute = pathname === "/";
  const isBookRoute =
    pathname === "/library" || pathname.startsWith("/library/");
  const isNewBookRoute = pathname === "/library/new";
  const isPeopleRoute = pathname === "/pessoas";
  const isExploreRoute = pathname === "/explorar" || pathname.startsWith("/explorar/");

  return (
    <motion.nav
      initial={{ y: 0 }}
      animate={{ y: isVisible ? 0 : "-100%" }}
      transition={{
        duration: 0.3,
        ease: "easeInOut",
      }}
      /*
       * Sombra suave para destacar do conteúdo. Some quando o cabeçalho se
       * esconde, senão ela apareceria como uma faixa no topo da tela.
       */
      className={`fixed left-0 top-0 z-50 h-20 w-full border-b border-contrast/10 bg-primary transition-shadow duration-300 sm:h-24 ${
        isVisible
          ? "shadow-[0_3px_0_-1px_rgb(0_0_0/0.35),0_12px_26px_-8px_rgb(0_0_0/0.8)]"
          : "shadow-none"
      }`}
    >
      <div className="font-sans mx-auto grid h-full grid-cols-[1fr_auto] items-center px-2 sm:px-6">
        <div className="flex items-center gap-3 sm:gap-8">
          <Link
            href="/"
            data-motion-icon-group
            aria-label="Rainbound — página inicial"
            aria-current={isHomeRoute ? "page" : undefined}
            className={`title-shelf flex cursor-pointer items-center justify-center gap-2 whitespace-nowrap text-3xl transition ${
              isHomeRoute
                ? "text-interaction"
                : "text-contrast opacity-60 hover:text-interaction hover:opacity-100"
            }`}
          >
            <CloudRainWind aria-hidden="true" trigger="parent-hover" />

            <span className="hidden sm:inline">Rainbound</span>
          </Link>

          {account && (
            <Link
              href="/library"
              data-tour="nav-library"
              aria-label="Biblioteca"
              title="Biblioteca"
              aria-current={isBookRoute && !isNewBookRoute ? "page" : undefined}
              className={`relative flex h-10 items-center px-2 text-sm font-medium uppercase tracking-widest text-contrast transition sm:h-auto sm:px-1 sm:py-1 sm:text-base ${
                isBookRoute && !isNewBookRoute ? "" : "opacity-60 hover:opacity-100"
              }`}
            >
              {isBookRoute && !isNewBookRoute && (
                <TabMark group="navbar-tabs" className="inset-x-0 bottom-0 h-0.5 bg-danger" />
              )}
              <Library size={20} aria-hidden="true" className="sm:hidden" />
              <span className="hidden sm:inline">Biblioteca</span>
            </Link>
          )}

          {/* O Explorar é aberto a visitantes. */}
          <Link
            href="/explorar"
            data-tour="nav-explore"
            aria-label="Explorar"
            title="Explorar"
            aria-current={isExploreRoute ? "page" : undefined}
            className={`relative flex h-10 items-center px-2 text-sm font-medium uppercase tracking-widest text-contrast transition sm:h-auto sm:px-1 sm:py-1 sm:text-base ${
              isExploreRoute ? "" : "opacity-60 hover:opacity-100"
            }`}
          >
            {isExploreRoute && <TabMark group="navbar-tabs" className="inset-x-0 bottom-0 h-0.5 bg-danger" />}
            <Compass size={20} aria-hidden="true" className="sm:hidden" />
            <span className="hidden sm:inline">Explorar</span>
          </Link>
        </div>

        <div className="mr-1 flex items-center justify-end gap-1 sm:mr-4 sm:gap-2">
          {!account && (
            <Link
              href="/login"
              className="btn-shelf bg-danger text-primary hover:bg-contrast"
            >
              Entrar
            </Link>
          )}

          {account && (
            <Link
              href="/library/new"
              data-tour="nav-add"
              aria-label="Adicionar livro"
              title="Adicionar livro"
              aria-current={isNewBookRoute ? "page" : undefined}
              className={`flex h-10 w-10 items-center justify-center text-xl transition ${
                isNewBookRoute
                  ? "bg-danger text-primary"
                  : "text-danger hover:text-contrast"
              }`}
            >
              <Plus />
            </Link>
          )}

          {account && (
            <Link
              href="/pessoas"
              data-tour="nav-people"
              aria-label="Pessoas"
              title="Pessoas"
              aria-current={isPeopleRoute ? "page" : undefined}
              className={`flex h-10 w-10 items-center justify-center transition-colors ${
                isPeopleRoute
                  ? "bg-contrast text-primary"
                  : "text-contrast/70 hover:bg-contrast/10 hover:text-contrast"
              }`}
            >
              <Users size={19} />
            </Link>
          )}

          {account && <NotificationBell initialUnread={account.unreadNotifications} />}


          {account && (
            <AccountMenu
              displayName={account.name}
              profileUsername={account.profileUsername}
              avatar={account.avatar}
              adminPending={account.isAdmin ? account.adminPending : null}
              needsEmail={account.needsEmail}
            />
          )}
        </div>
      </div>
    </motion.nav>
  );
}
