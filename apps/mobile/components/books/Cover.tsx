import { Image } from "expo-image";
import { View } from "react-native";

/*
 * Capa pequena dos widgets, na proporção de capa (7:10). Sem capa, o
 * fundo escuro no lugar (a capa padrão do site é um arquivo dele).
 */
export default function Cover({ uri, width, muted = false }: { uri: string | null; width: number; muted?: boolean }) {
  const height = Math.round((width * 10) / 7);

  return (
    <View className="bg-darkest" style={{ width, height, opacity: muted ? 0.6 : 1 }}>
      {uri && <Image source={uri} contentFit="cover" transition={150} style={{ width, height }} />}
    </View>
  );
}
