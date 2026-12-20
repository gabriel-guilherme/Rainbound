import "../global.css";

import { useFonts } from "expo-font";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { focusManager, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { AppState, StyleSheet, View } from "react-native";

import UpdateRequired from "@/components/common/UpdateRequired";
import { useAppOutdated } from "@/lib/appUpdate";
import { SCREEN_STATUS_BAR } from "@/lib/statusBar";
import { appFonts } from "@/theme/fonts";
import palette from "@/theme/palette";

void SplashScreen.preventAutoHideAsync();

/*
 * Raiz do app: as fontes (a abertura espera carregar), o cache da API e a pilha
 * de telas; as com login ficam em (app). Com o app abaixo da versão mínima,
 * a tela de atualizar cobre tudo (lib/appUpdate.ts).
 */
export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts(appFonts);
  const outdated = useAppOutdated();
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
      {!SCREEN_STATUS_BAR && <StatusBar style="light" />}
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: palette.page },
          ...(SCREEN_STATUS_BAR && { statusBarStyle: "light" as const }),
        }}
      />
      {outdated && (
        <View style={[StyleSheet.absoluteFill, { backgroundColor: palette.page }]}>
          <UpdateRequired message={outdated} />
        </View>
      )}
    </QueryClientProvider>
  );
}
