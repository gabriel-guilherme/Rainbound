import { useInfiniteQuery, useQuery, type QueryClient } from "@tanstack/react-query";

import { type NotificationGroup, NotificationPageSchema } from "@rainbound/core/notifications/contracts";

import { apiFetch } from "../api";

export type { NotificationGroup };

export const UNREAD_KEY = ["notifications", "unread"] as const;
export const NOTIFICATIONS_KEY = ["notifications", "list"] as const;

/* Quantas não lidas (o número do sino e o ponto na aba Início). */
export function useUnreadCount(enabled = true) {
  return useQuery({
    queryKey: UNREAD_KEY,
    queryFn: async () => (await apiFetch<{ unread: number }>("/v1/notifications/unread")).unread,
    enabled,
  });
}

/* As notificações agrupadas por dia (as mesmas do site), de 20 em 20 ao rolar. */
export function useNotificationPages() {
  return useInfiniteQuery({
    queryKey: NOTIFICATIONS_KEY,
    initialPageParam: null as string | null,
    queryFn: ({ pageParam }) =>
      apiFetch("/v1/notifications", { query: { before: pageParam ?? undefined }, schema: NotificationPageSchema }),
    getNextPageParam: (last) => last.nextCursor,
  });
}

/* Algo mudou (aviso do canal em tempo real ou voltar ao app): recarrega o sino e a lista. */
export function refreshNotifications(queryClient: QueryClient) {
  return queryClient.invalidateQueries({ queryKey: ["notifications"] });
}

/* Abrir a lista marca tudo como lido, como no site. */
export async function markAllRead(queryClient: QueryClient) {
  await apiFetch("/v1/notifications/read", { method: "POST" });
  queryClient.setQueryData(UNREAD_KEY, 0);
}
