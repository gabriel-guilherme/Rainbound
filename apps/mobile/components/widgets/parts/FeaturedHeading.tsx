import { Text, View } from "react-native";

/* Chamada, título e uma linha, sem capa (ao lado da fileira ou da prateleira nas versões largas). */
export default function FeaturedHeading({ eyebrow, title, subtitle }: { eyebrow: string; title: string; subtitle: string }) {
  return (
    <View className="min-w-0 gap-1">
      <Text className="font-sans text-[11px] uppercase tracking-[2px] text-danger">{eyebrow}</Text>
      <Text numberOfLines={2} className="font-display text-2xl uppercase leading-[24px] text-contrast">
        {title}
      </Text>
      <Text numberOfLines={1} className="font-sans text-sm text-contrast/60">
        {subtitle}
      </Text>
    </View>
  );
}
