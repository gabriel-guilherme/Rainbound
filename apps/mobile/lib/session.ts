import { useQuery } from "@tanstack/react-query";

import { type Me, MeSchema } from "@rainbound/core/auth/contracts";

import { ApiError, apiFetch } from "./api";

export const ME_QUERY_KEY = ["me"] as const;

/*
 * Quem está logado, ou null sem sessão; aceita qualquer status (quem chama
 * decide para onde levar).
 */
export function useMe() {
  return useQuery<Me | null>({
    queryKey: ME_QUERY_KEY,
    queryFn: async () => {
      try {
        return await apiFetch("/v1/me", { schema: MeSchema });
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) return null;

        throw error;
      }
    },
    staleTime: 60_000,
  });
}
