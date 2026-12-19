import { Pressable, ScrollView, Text, View } from "react-native";

import { tapFeedback } from "@/lib/haptics";

/*
 * Abas de um carrossel de widgets (as do site no celular): botões com a
 * ativa clara, rolando de lado se não couberem. Some com uma aba só.
 */
export default function CarouselTabs({
  label,
  tabs,
  current,
  onSelect,
}: {
  /* Nome do carrossel para leitores de tela. */
  label: string;
  tabs: { id: string; label: string }[];
  current: string | undefined;
  onSelect: (id: string) => void;
}) {
  if (tabs.length < 2) return null;

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      accessibilityRole="tablist"
      accessibilityLabel={label}
      contentContainerClassName="gap-1 px-4"
    >
      {tabs.map((tab) => {
        const selected = tab.id === current;

        return (
          <Pressable
            key={tab.id}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            onPress={() => {
              if (selected) return;

              tapFeedback();
              onSelect(tab.id);
            }}
            className={`h-11 justify-center px-2.5 ${selected ? "bg-contrast" : ""}`}
          >
            <View>
              <Text className={`font-display text-base uppercase ${selected ? "text-primary" : "text-contrast/75"}`}>{tab.label}</Text>
            </View>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}
