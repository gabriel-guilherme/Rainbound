import { ActivityIndicator, View } from "react-native";

import palette from "@/theme/palette";

/* Enquanto descobre quem está logado. */
export default function LoadingScreen() {
  return (
    <View className="flex-1 items-center justify-center bg-page">
      <ActivityIndicator size="large" color={palette.contrast} />
    </View>
  );
}
