import { useQuery } from "@tanstack/react-query";

import { MeSchema, type Me } from "@rainbound/contracts/me";

import { ApiError, apiFetch } from "./api";

export const ME_QUERY_KEY = ["me"] as const;

/*
 * Quem está logado (GET /v1/me), ou null sem sessão. Aceita qualquer
 * status da conta: quem chama decide para onde levar (estante, espera ou
 * login), como o site.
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
