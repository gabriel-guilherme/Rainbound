import type { ReactNode } from "react";
import { View } from "react-native";

/*
 * A tábua em que os livros se apoiam, com as duas versões do site:
 * - shelf (`.shelf-plank`): a madeira da estante, com a sombra embaixo
 *   (estante, "Adicionados recentemente");
 * - card (`.card-plank`): mais escura e fina, dentro dos cartões (widgets).
 */
export default function Plank({ children, height, variant = "shelf" }: { children: ReactNode; height?: number; variant?: "shelf" | "card" }) {
  return (
    <View>
      <View style={height ? { height } : undefined} className={`justify-end ${variant === "shelf" ? "border-b-[10px] border-plank" : "border-b-[8px] border-card-plank"}`}>
        {children}
      </View>
      {variant === "shelf" && <View className="h-[5px] bg-black/55" />}
    </View>
  );
}
