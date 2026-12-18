import type { ReactNode } from "react";
import { ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

/*
 * Moldura de uma tela: o fundo da página do site, a área segura (entalhe,
 * barra de gestos) e as margens. `scroll`: o conteúdo rola.
 */
export default function Screen({ children, scroll = false }: { children: ReactNode; scroll?: boolean }) {
  return (
    <SafeAreaView edges={["top", "left", "right"]} className="flex-1 bg-page">
      {scroll ? (
        <ScrollView contentContainerClassName="gap-6 px-4 pb-10 pt-4">{children}</ScrollView>
      ) : (
        <View className="flex-1 gap-6 px-4 pt-4">{children}</View>
      )}
    </SafeAreaView>
  );
}
