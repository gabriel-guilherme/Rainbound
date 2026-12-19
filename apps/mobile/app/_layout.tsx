import "../global.css";

import { useFonts } from "expo-font";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { focusManager, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { AppState } from "react-native";

import { appFonts } from "@/theme/fonts";
import palette from "@/theme/palette";

void SplashScreen.preventAutoHideAsync();

/*
 * Raiz do app: as fontes do site (a abertura fica até carregarem), o cache
 * das chamadas à API (TanStack Query) e a pilha de telas. As telas com
 * login ficam em (app), com as abas; login e espera ficam fora delas.
 */
export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts(appFonts);
  const [queryClient] = useState(() => new QueryClient({ defaultOptions: { queries: { retry: 1 } } }));

  useEffect(() => {
    if (fontsLoaded || fontError) void SplashScreen.hideAsync();
  }, [fontsLoaded, fontError]);

  /* Voltar ao app conta como "foco": o que ficou velho recarrega (contagem do sino, estante). */
  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) => focusManager.setFocused(state === "active"));

    return () => subscription.remove();
  }, []);

  if (!fontsLoaded && !fontError) return null;

  return (
    <QueryClientProvider client={queryClient}>
      <StatusBar style="light" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: palette.page } }} />
    </QueryClientProvider>
  );
}
