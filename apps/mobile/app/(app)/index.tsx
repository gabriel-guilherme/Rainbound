import { Text, View } from "react-native";

import Screen from "@/components/Screen";
import Title from "@/components/Title";
import { useMe } from "@/lib/session";

/* Início: por enquanto, a saudação. A janela, a sequência e os widgets vêm nas próximas etapas. */
export default function HomeScreen() {
  const { data: me } = useMe();

  return (
    <Screen scroll>
      <Title size="xl">Início</Title>
      <View className="gap-2 border-b-[12px] border-plank bg-primary px-5 py-6">
        <Text className="font-display text-3xl uppercase text-contrast">Olá, @{me?.username}</Text>
        <Text className="font-sans text-base text-contrast/70">
          Esta é a primeira versão do app.
        </Text>
      </View>
    </Screen>
  );
}
