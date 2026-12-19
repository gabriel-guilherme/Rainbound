import { useQueryClient } from "@tanstack/react-query";
import { Text, View } from "react-native";

import Button from "@/components/common/Button";
import Screen from "@/components/common/Screen";
import Title from "@/components/common/Title";
import { useMe } from "@/lib/session";
import { signOutOfDevice } from "@/lib/signOut";

/* A conta: quem está logado e sair. As configurações vêm nas próximas etapas. */
export default function AccountScreen() {
  const queryClient = useQueryClient();
  const { data: me } = useMe();

  return (
    <Screen scroll>
      <Title size="xl">Conta</Title>
      <View className="gap-1 bg-primary px-5 py-5">
        <Text className="font-display text-3xl uppercase text-contrast">@{me?.username}</Text>
        <Text className="font-sans text-base text-contrast/70">{me?.email}</Text>
      </View>
      <Button label="Sair" variant="ghost" onPress={() => void signOutOfDevice(queryClient)} />
    </Screen>
  );
}
