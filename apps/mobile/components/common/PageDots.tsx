import { View } from "react-native";

/* Onde o carrossel está: um traço por página, o atual mais largo. Só para ver (as abas dizem o mesmo). */
export default function PageDots({ total, current }: { total: number; current: number }) {
  if (total < 2) return null;

  return (
    <View importantForAccessibility="no-hide-descendants" className="flex-row justify-center gap-1.5">
      {Array.from({ length: total }, (_, index) => (
        <View key={index} className={`h-1 ${index === current ? "w-[18px] bg-contrast" : "w-1.5 bg-contrast/30"}`} />
      ))}
    </View>
  );
}
