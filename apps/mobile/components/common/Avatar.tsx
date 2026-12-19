import { Text, View } from "react-native";

import type { Avatar as AvatarData } from "@rainbound/core/profile/avatar";

/* O avatar de uma pessoa como no site: a inicial sobre a cor escolhida. */
export default function Avatar({ avatar, size = 36, overlap = false }: { avatar: AvatarData; size?: number; overlap?: boolean }) {
  return (
    <View
      style={{ width: size, height: size, backgroundColor: avatar.background, marginLeft: overlap ? -size / 3 : 0 }}
      className="items-center justify-center rounded-full border-2 border-primary"
    >
      <Text className="font-display" style={{ color: avatar.foreground, fontSize: size / 2 }}>
        {avatar.letter}
      </Text>
    </View>
  );
}
