"use client";

import { Bell, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";

import { DROPDOWN_MOTION } from "@/components/common/dropdownMotion";
import NotificationBadge from "@/components/common/NotificationBadge";
import { loadNotifications, markNotificationsRead } from "@/app/notifications/actions";
import type { NotificationPage } from "@rainbound/core/notifications/contracts";

import NotificationFeed from "./NotificationFeed";
import { useNotificationStream } from "./useNotificationStream";

const POLL_INTERVAL_MS = 60_000;

/*
 * Sino da barra do topo: número de não lidas e o painel com as recentes.
 * Em tempo real pelo canal da API (useNotificationStream): a contagem é
 * consultada de novo quando chega um aviso. Sem o canal, consulta
 * /api/notifications/unread a cada minuto; com ou sem ele, também ao
 * trocar de página e ao voltar para a aba. Abrir o painel marca tudo como
 * lido. No celular, o painel ocupa a tela. O painel cai do sino ao abrir
 * e sobe ao fechar; o sino balança quando a contagem sobe sozinha.
 */
export default function NotificationBell({ initialUnread }: { initialUnread: number }) {
  const pathname = usePathname();
  const rootRef = useRef<HTMLDivElement>(null);
  const [unread, setUnread] = useState(initialUnread);
  const [isOpen, setIsOpen] = useState(false);
  const [page, setPage] = useState<NotificationPage | null>(null);
  const [openCount, setOpenCount] = useState(0);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [now, setNow] = useState(0);
  const [, startLoading] = useTransition();
  /* Quantas vezes a contagem subiu: cada uma balança o sino (key do ícone). */
  const [rings, setRings] = useState(0);
  const [lastUnread, setLastUnread] = useState(initialUnread);

  if (unread !== lastUnread) {
    if (unread > lastUnread) setRings(rings + 1);
    setLastUnread(unread);
  }

  const refreshCount = useCallback(async () => {
    try {
      const response = await fetch("/api/notifications/unread", { cache: "no-store" });

      if (!response.ok) return;

      const data: { unread?: number } = await response.json();

      if (typeof data.unread === "number") setUnread(data.unread);
    } catch {
      /* Sem rede: tenta de novo na próxima vez. */
    }
  }, []);

  const live = useNotificationStream(refreshCount);

  /* A cada minuto (só sem o canal em tempo real) e ao voltar para a aba. */
  useEffect(() => {
    const interval = setInterval(() => {
      if (!live.current) void refreshCount();
    }, POLL_INTERVAL_MS);

    function handleVisibility() {
      if (document.visibilityState === "visible") void refreshCount();
    }

    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [live, refreshCount]);

  /* Ao trocar de página. */
  useEffect(() => {
    void refreshCount();
  }, [pathname, refreshCount]);

  /* Fecha ao clicar fora ou com Esc. */
  useEffect(() => {
    if (!isOpen) return;

    function handlePointer(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setIsOpen(false);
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

  function open() {
    setIsOpen(true);
    setNow(Date.now());
    setPage(null);
    setOpenCount((count) => count + 1);

    startLoading(async () => {
      const loaded = await loadNotifications();

      setPage(loaded);
      setUnread(0);

      if (loaded.groups.some((group) => group.unread)) await markNotificationsRead();
    });
  }

  const label = unread > 0 ? `Notificações (${unread} novas)` : "Notificações";

  return (
    <div ref={rootRef} data-tour="nav-notifications" className="relative">
      <button
        type="button"
        onClick={() => (isOpen ? setIsOpen(false) : open())}
        aria-label={label}
        title="Notificações"
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        className={`relative flex h-10 w-10 cursor-pointer items-center justify-center transition-colors ${
          isOpen ? "bg-contrast text-primary" : "text-contrast/70 hover:bg-contrast/10 hover:text-contrast"
        }`}
      >
        <motion.span
          key={rings}
          aria-hidden="true"
          animate={rings > 0 ? { rotate: [0, -16, 13, -9, 5, 0] } : undefined}
          transition={{ duration: 0.6, ease: "easeOut" }}
          style={{ transformOrigin: "50% 15%" }}
          className="flex"
        >
          <Bell size={19} />
        </motion.span>
        {unread > 0 && <NotificationBadge count={unread} corner />}
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.section
            {...DROPDOWN_MOTION}
            role="dialog"
            aria-label="Notificações"
            className="z-20 flex flex-col bg-primary shadow-hard-lg ring-1 ring-contrast/10 max-sm:fixed max-sm:inset-0 sm:absolute sm:right-0 sm:top-full sm:mt-2 sm:max-h-[70dvh] sm:w-[26rem]"
          >
            <div className="flex items-center justify-between gap-3 border-b border-contrast/10 px-4 py-3">
              <h2 className="title-shelf text-2xl">Notificações</h2>
              <div className="flex items-center gap-2">
                <Link
                  href="/notificacoes"
                  onClick={() => setIsOpen(false)}
                  className="text-xs uppercase tracking-widest text-contrast/70 hover:text-contrast"
                >
                  Ver todas
                </Link>
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  aria-label="Fechar"
                  className="flex size-10 cursor-pointer items-center justify-center text-contrast/70 hover:bg-contrast/10 hover:text-contrast sm:hidden"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto scrollbar-thin">
              {page === null ? (
                <p className="px-4 py-8 text-center text-sm text-contrast/70">Carregando…</p>
              ) : (
                <NotificationFeed
                  key={openCount}
                  initial={page}
                  now={now}
                  scrollRoot={scrollRef}
                  onNavigate={() => setIsOpen(false)}
                />
              )}
            </div>
          </motion.section>
        )}
      </AnimatePresence>
    </div>
  );
}
