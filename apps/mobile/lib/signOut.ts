import type { QueryClient } from "@tanstack/react-query";
import { router } from "expo-router";

import { authClient } from "./auth";

/* Sai da conta: encerra a sessão na API, apaga a do aparelho e o cache, e volta ao login. */
export async function signOutOfDevice(queryClient: QueryClient) {
  try {
    await authClient.signOut();
  } finally {
    queryClient.clear();
    router.replace("/login");
  }
}
