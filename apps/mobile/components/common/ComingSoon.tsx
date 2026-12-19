import { Text, View } from "react-native";

import Screen from "./Screen";
import Title from "./Title";

/* Tela que ainda vai ser feita numa próxima etapa do app. */
export default function ComingSoon({ title, text }: { title: string; text: string }) {
  return (
    <Screen>
      <Title>{title}</Title>
      <View className="border-b-[12px] border-plank bg-primary/40 px-5 py-10">
        <Text className="text-center font-sans text-base text-contrast/70">{text}</Text>
      </View>
    </Screen>
  );
}
