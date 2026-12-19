import { Pressable, ScrollView, Text, View } from "react-native";

import type { ShelfTab } from "@rainbound/core/shelves/groups";

/*
 * Abas da estante (Todas, os tipos que a pessoa tem, Séries e a prateleira
 * aberta), montadas pelo core (buildShelfTabs) como no site. Rolam de lado;
 * a ativa ganha o traço vermelho.
 */
export default function LibraryTabs({ tabs, onSelect }: { tabs: ShelfTab[]; onSelect: (key: string) => void }) {
  return (
    <View className="border-b border-contrast/10">
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="px-2.5">
        {tabs.map((tab) => (
          <Pressable
            key={tab.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: tab.active }}
            onPress={() => onSelect(tab.key)}
            className="min-h-[44px] flex-row items-baseline gap-1.5 px-2 pb-2.5 pt-2.5"
          >
            <Text className={`font-display text-lg uppercase ${tab.active ? "text-contrast" : "text-contrast/70"}`}>{tab.label}</Text>
            {tab.count !== null && <Text className="font-sans text-xs text-contrast/70">{tab.count}</Text>}
            {tab.active && <View className="absolute bottom-0 left-2 right-2 h-[3px] bg-danger" />}
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}
