import { ActivityIndicator, Pressable, Text } from "react-native";

import palette from "@/theme/palette";

type ButtonProps = {
  label: string;
  onPress: () => void;
  /* "primary": o botão de ação do site (fundo danger); "ghost": só o contorno. */
  variant?: "primary" | "ghost";
  loading?: boolean;
  disabled?: boolean;
};

/* Botão do app no estilo do btn-shelf do site: retangular, título em caixa alta. */
export default function Button({ label, onPress, variant = "primary", loading = false, disabled = false }: ButtonProps) {
  const isPrimary = variant === "primary";
  const inactive = disabled || loading;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: inactive, busy: loading }}
      onPress={onPress}
      disabled={inactive}
      className={`h-12 flex-row items-center justify-center gap-2 px-5 active:opacity-80 ${
        isPrimary ? "bg-danger" : "border-2 border-contrast/30"
      } ${inactive ? "opacity-60" : ""}`}
    >
      {loading && <ActivityIndicator color={isPrimary ? palette.primary : palette.contrast} />}
      <Text className={`font-display text-xl uppercase ${isPrimary ? "text-primary" : "text-contrast"}`}>{label}</Text>
    </Pressable>
  );
}
