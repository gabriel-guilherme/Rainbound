import { Text } from "react-native";

import { MAX_RATING } from "@rainbound/core/books/labels";

/* As estrelas de uma nota (cheias e vazias), com o valor para leitores de tela. */
export default function Stars({ value, size = 12 }: { value: number; size?: number }) {
  return (
    <Text accessibilityLabel={`${value} de ${MAX_RATING} estrelas`} style={{ fontSize: size, letterSpacing: 1 }}>
      <Text className="text-danger">{"★".repeat(value)}</Text>
      <Text className="text-contrast/25">{"★".repeat(Math.max(MAX_RATING - value, 0))}</Text>
    </Text>
  );
}
