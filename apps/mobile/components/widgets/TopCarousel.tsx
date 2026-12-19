import { useEffect, useRef, useState, type ComponentRef, type ReactNode } from "react";
import { ScrollView, useWindowDimensions, View, type NativeScrollEvent, type NativeSyntheticEvent } from "react-native";
import Animated, { Easing, ReduceMotion, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";

import type { DashboardTab, WidgetId } from "@rainbound/core/dashboardLayout";

import CarouselTabs from "@/components/common/CarouselTabs";
import PageDots from "@/components/common/PageDots";

const RESIZE = { duration: 240, easing: Easing.bezier(0.2, 0.8, 0.2, 1), reduceMotion: ReduceMotion.System };

/*
 * Carrossel de cima (versão larga): uma aba por página, com os widgets um
 * embaixo do outro. Troca arrastando ou pelas abas; a altura acompanha a
 * aba à vista (desliza até a nova).
 */
export default function TopCarousel({ tabs, renderWidget }: { tabs: DashboardTab[]; renderWidget: (tab: DashboardTab, widget: WidgetId) => ReactNode }) {
  const { width } = useWindowDimensions();
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const [current, setCurrent] = useState(0);
  const [heights, setHeights] = useState<Record<string, number>>({});
  const height = useSharedValue(0);
  const index = Math.min(current, Math.max(tabs.length - 1, 0));
  const currentId = tabs[index]?.id;
  const targetHeight = currentId ? heights[currentId] : undefined;

  useEffect(() => {
    if (!targetHeight) return;

    height.value = height.value === 0 ? targetHeight : withTiming(targetHeight, RESIZE);
  }, [targetHeight, height]);

  const frame = useAnimatedStyle(() => (height.value > 0 ? { height: height.value } : {}));

  const goTo = (id: string) => {
    const next = tabs.findIndex((tab) => tab.id === id);

    if (next < 0) return;

    setCurrent(next);
    scrollRef.current?.scrollTo({ x: next * width, animated: true });
  };

  const onScrollEnd = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    setCurrent(Math.round(event.nativeEvent.contentOffset.x / width));
  };

  if (tabs.length === 0) return null;

  return (
    <View className="gap-3">
      <CarouselTabs label="Widgets de cima" tabs={tabs} current={currentId} onSelect={goTo} />

      <Animated.View style={[{ overflow: "hidden" }, frame]}>
        <ScrollView
          ref={scrollRef}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={onScrollEnd}
          scrollEnabled={tabs.length > 1}
        >
          {tabs.map((tab, tabIndex) => (
            <View
              key={tab.id}
              accessibilityElementsHidden={tabIndex !== index}
              importantForAccessibility={tabIndex === index ? "auto" : "no-hide-descendants"}
              onLayout={(event) => {
                const measured = Math.ceil(event.nativeEvent.layout.height);

                setHeights((before) => (before[tab.id] === measured ? before : { ...before, [tab.id]: measured }));
              }}
              className="gap-4 self-start px-4"
              style={{ width }}
            >
              {tab.widgets.map((widget) => (
                <View key={widget}>{renderWidget(tab, widget)}</View>
              ))}
            </View>
          ))}
        </ScrollView>
      </Animated.View>

      <PageDots total={tabs.length} current={index} />
    </View>
  );
}
