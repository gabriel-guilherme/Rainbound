import { Text, TextInput, View, type TextInputProps } from "react-native";

import palette from "@/theme/palette";

/* Campo com rótulo, no visual dos campos do site (fundo escuro, borda fina). */
export default function TextField({ label, ...input }: TextInputProps & { label: string }) {
  return (
    <View className="gap-1.5">
      <Text className="font-sans-medium text-sm text-contrast/70">{label}</Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={`${palette.contrast}66`}
        selectionColor={palette.interaction}
        className="h-12 border border-contrast/20 bg-darkest px-3 font-sans text-base text-contrast"
        {...input}
      />
    </View>
  );
}
