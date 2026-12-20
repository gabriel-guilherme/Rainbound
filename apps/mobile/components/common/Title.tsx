import type { ReactNode } from "react";
import { Text } from "react-native";

/* Título no estilo do site (title-shelf): Big Shoulders, caixa alta, apertado. */
export default function Title({ children, size = "lg" }: { children: ReactNode; size?: "md" | "lg" | "xl" }) {
  const sizeClass = size === "xl" ? "text-5xl" : size === "lg" ? "text-4xl" : "text-2xl";

  return (
    <Text accessibilityRole="header" className={`font-display uppercase leading-none text-contrast ${sizeClass}`}>
      {children}
    </Text>
  );
}
