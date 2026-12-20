import { Pressable, Text, View } from "react-native";

import { statusLabel, statusOptions } from "@rainbound/core/books/labels";
import type { ReadingStatus } from "@rainbound/core/common/enums";

import { statusColors } from "@/lib/status";

/* O status de leitura em quatro botões, com a faixa da cor de cada um (gaveta e página do livro). */
export default function StatusPicker({
  status,
  onChange,
  disabled = false,
}: {
  status: ReadingStatus;
  onChange: (next: ReadingStatus) => void;
  disabled?: boolean;
}) {
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel="Status de leitura" className="flex-row gap-1">
      {statusOptions.map((option) => {
        const on = status === option;

        return (
          <Pressable
            key={option}
            accessibilityRole="radio"
            accessibilityState={{ checked: on, disabled }}
            disabled={disabled}
            onPress={() => !on && onChange(option)}
            className={`h-[46px] flex-1 items-center justify-center overflow-hidden pt-1 ${on ? "bg-contrast" : "bg-contrast/5"}`}
          >
            <View className="absolute left-0 right-0 top-0 h-1" style={{ backgroundColor: statusColors[option] }} />
            <Text className={`font-sans-semibold text-xs ${on ? "text-primary" : "text-contrast"}`}>{statusLabel[option]}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}
