import { ActivityIndicator, Pressable, Text, View } from "react-native";

import palette from "@/theme/palette";

/*
 * O widget enquanto os dados não chegam: carregando ou o erro com
 * "Tentar de novo".
 */
export default function WidgetState({ query }: { query: { isError: boolean; refetch: () => unknown } }) {
  if (query.isError) {
    return (
      <View className="min-h-20 items-start justify-center gap-2">
        <Text className="font-sans text-sm text-contrast/70">Não deu para carregar.</Text>
        <Pressable accessibilityRole="button" onPress={() => void query.refetch()} hitSlop={8}>
          <Text className="font-sans-semibold text-sm text-danger">Tentar de novo</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View className="min-h-20 items-center justify-center">
      <ActivityIndicator color={palette.contrast} accessibilityLabel="Carregando" />
    </View>
  );
}
