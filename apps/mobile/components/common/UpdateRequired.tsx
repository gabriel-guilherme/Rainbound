import { Linking, Text, View } from "react-native";

import { APP_VERSION, STORE_URL } from "@/lib/config";

import Button from "./Button";
import Screen from "./Screen";
import Title from "./Title";

/* Tela que cobre o app quando a versão instalada não funciona mais com a API (lib/appUpdate.ts). */
export default function UpdateRequired({ message }: { message: string }) {
  const storeUrl = STORE_URL;

  return (
    <Screen>
      <View className="flex-1 justify-center gap-6">
        <Title>Atualize o Rainbound</Title>
        <Text className="font-sans text-base text-contrast/80">{message}</Text>
        {storeUrl && <Button label="Abrir a loja" onPress={() => void Linking.openURL(storeUrl)} />}
        {APP_VERSION && <Text className="font-sans text-sm text-contrast/50">Versão instalada: {APP_VERSION}</Text>}
      </View>
    </Screen>
  );
}
