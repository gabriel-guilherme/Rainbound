import type { QueryClient } from "@tanstack/react-query";
import { router } from "expo-router";

import { authClient } from "./auth";
import { clearStreakDevice, flushReadingTime } from "./streak/store";
import { clearHomeSections } from "./home/sections";
import { clearDashboardLayout } from "./widgets/layout";

/*
 * Sai da conta: envia o tempo de leitura que falta, encerra a sessão na
 * API, apaga a do aparelho, a sessão de leitura, a arrumação dos widgets e
 * das seções e o cache, e volta ao login.
 */
export async function signOutOfDevice(queryClient: QueryClient) {
  try {
    await flushReadingTime();
    await authClient.signOut();
  } finally {
    await clearStreakDevice();
    await clearDashboardLayout();
    await clearHomeSections();
    queryClient.clear();
    router.replace("/login");
  }
}
