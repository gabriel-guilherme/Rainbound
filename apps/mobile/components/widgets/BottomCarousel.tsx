import { useRef, useState, type ComponentRef, type ReactNode } from "react";
import { ScrollView, useWindowDimensions, View, type NativeScrollEvent, type NativeSyntheticEvent } from "react-native";

import type { DashboardTab, WidgetId } from "@rainbound/core/dashboardLayout";

import CarouselTabs from "@/components/common/CarouselTabs";
import PageDots from "@/components/common/PageDots";

const GAP = 12;
const SIDE = 16;

/*
 * Carrossel de baixo (versão lado a lado): os widgets de todas as abas numa
 * fileira só, cada um com ~85% da largura e o próximo espiando (como o site
 * no celular). Arrastar anda de widget em widget e a aba marcada segue o
 * que está à vista; tocar numa aba leva ao primeiro widget dela.
 */
export default function BottomCarousel({
  tabs,
  renderWidget,
}: {
  tabs: DashboardTab[];
  renderWidget: (tab: DashboardTab, widget: WidgetId) => ReactNode;
}) {
  const { width } = useWindowDimensions();
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const [current, setCurrent] = useState(0);

  const slots = tabs.flatMap((tab) => tab.widgets.map((widget) => ({ tab, widget })));
  const cardWidth = slots.length > 1 ? Math.round(width * 0.85) : width - SIDE * 2;
  const step = cardWidth + GAP;
  const index = Math.min(current, Math.max(slots.length - 1, 0));

  const goTo = (id: string) => {
    const next = slots.findIndex((slot) => slot.tab.id === id);

    if (next < 0) return;

    setCurrent(next);
    scrollRef.current?.scrollTo({ x: next * step, animated: true });
  };

  const onScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const next = Math.min(Math.max(Math.round(event.nativeEvent.contentOffset.x / step), 0), slots.length - 1);

    if (next !== current) setCurrent(next);
  };

  if (slots.length === 0) return null;

  return (
    <View className="gap-3">
      <CarouselTabs label="Widgets de baixo" tabs={tabs.filter((tab) => tab.widgets.length > 0)} current={slots[index]?.tab.id} onSelect={goTo} />

      <ScrollView
        ref={scrollRef}
        horizontal
        showsHorizontalScrollIndicator={false}
        snapToInterval={step}
        decelerationRate="fast"
        disableIntervalMomentum
        onScroll={onScroll}
        scrollEventThrottle={32}
        scrollEnabled={slots.length > 1}
        contentContainerStyle={{ paddingHorizontal: SIDE, gap: GAP }}
      >
        {slots.map(({ tab, widget }) => (
          <View key={`${tab.id}:${widget}`} style={{ width: cardWidth }}>
            {renderWidget(tab, widget)}
          </View>
        ))}
      </ScrollView>

      <PageDots total={slots.length} current={index} />
    </View>
  );
}
