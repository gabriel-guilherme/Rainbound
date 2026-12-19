import { useQueryClient } from "@tanstack/react-query";
import { Redirect } from "expo-router";
import { Text, View } from "react-native";

import Button from "@/components/common/Button";
import Screen from "@/components/common/Screen";
import Title from "@/components/common/Title";
import { useMe } from "@/lib/session";
import { signOutOfDevice } from "@/lib/signOut";

/* Conta ainda não aprovada (ou recusada): o mesmo aviso da tela de espera do site. */
export default function WaitingScreen() {
  const queryClient = useQueryClient();
  const { data: me, refetch, isFetching } = useMe();
  const rejected = me?.status === "REJECTED";

  /* Aprovada (ao conferir de novo) ou sem sessão: sai da espera. */
  if (me === null) return <Redirect href="/login" />;
  if (me?.status === "APPROVED") return <Redirect href="/" />;

  return (
    <Screen>
      <View className="flex-1 justify-center gap-6">
        <Title>{rejected ? "Pedido recusado" : "Quase lá"}</Title>
        <Text className="font-sans text-base text-contrast/80">
          {rejected
            ? "Seu pedido de acesso não foi aprovado."
            : "Seu pedido de acesso está esperando a aprovação. Você recebe um e-mail quando ela sair."}
        </Text>

        {!rejected && <Button label="Conferir de novo" variant="ghost" onPress={() => void refetch()} loading={isFetching} />}
        <Button label="Sair" variant="ghost" onPress={() => void signOutOfDevice(queryClient)} />
      </View>
    </Screen>
  );
}
