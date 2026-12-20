import { ChevronLeft, ChevronRight } from "lucide-react-native";
import { Pressable, View } from "react-native";

import { tapFeedback } from "@/lib/haptics";
import palette from "@/theme/palette";

/* Setas de voltar e avançar no cabeçalho de um widget (semanas, anos). */
export default function StepButtons({
  previousLabel,
  nextLabel,
  canPrevious,
  canNext,
  onPrevious,
  onNext,
}: {
  previousLabel: string;
  nextLabel: string;
  canPrevious: boolean;
  canNext: boolean;
  onPrevious: () => void;
  onNext: () => void;
}) {
  const button = (label: string, enabled: boolean, onPress: () => void, Icon: typeof ChevronLeft) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !enabled }}
      disabled={!enabled}
      onPress={() => {
        tapFeedback();
        onPress();
      }}
      hitSlop={4}
      className="h-10 w-10 items-center justify-center border border-contrast/25"
      style={{ opacity: enabled ? 1 : 0.3 }}
    >
      <Icon size={16} color={palette.contrast} />
    </Pressable>
  );

  return (
    <View className="flex-row gap-1.5">
      {button(previousLabel, canPrevious, onPrevious, ChevronLeft)}
      {button(nextLabel, canNext, onNext, ChevronRight)}
    </View>
  );
}
