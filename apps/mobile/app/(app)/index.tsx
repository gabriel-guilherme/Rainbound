import { useQueryClient } from "@tanstack/react-query";
import { useFocusEffect, useNavigation } from "expo-router";
import { setStatusBarStyle } from "expo-status-bar";
import { useCallback, useState } from "react";
import { RefreshControl, View } from "react-native";
import Animated, { useAnimatedReaction, useAnimatedScrollHandler, useSharedValue } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { scheduleOnRN } from "react-native-worklets";

import CompactHeader from "@/components/home/CompactHeader";
import ContinueCard from "@/components/home/ContinueCard";
import HomeWindow, { WINDOW_HEIGHT } from "@/components/home/HomeWindow";
import StreakBanner from "@/components/reading-streak/StreakBanner";
import StreakSheet from "@/components/reading-streak/StreakSheet";
import { useScreenActive } from "@/lib/useScreenActive";
import { isSkyBright, useSkyHour } from "@/components/rain-window/useSkyHour";
import HomeSections from "@/components/home/HomeSections";
import HomeWidgets from "@/components/widgets/HomeWidgets";
import { useHome } from "@/lib/home/queries";
import { refreshNotifications } from "@/lib/notifications/queries";
import { SCREEN_STATUS_BAR } from "@/lib/statusBar";
import { refreshWidgets } from "@/lib/widgets/data";
import palette from "@/theme/palette";

/*
 * Início do app: a janela como topo (vira faixa ao rolar), o Continuar no
 * peitoril, os widgets e as seções.
 */
export default function HomeScreen() {
  const queryClient = useQueryClient();
  const insets = useSafeAreaInsets();
  const { data: home, refetch, isPlaceholderData } = useHome();
  const [paused, setPaused] = useState(false);
  /* Fora do Início (outra aba ou app em segundo plano), a chuva para sem mudar o botão de pausa. */
  const screenActive = useScreenActive();
  const [streakOpen, setStreakOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const scrollY = useSharedValue(0);
  /* Quando o pé do vidro passa por baixo da faixa do topo (64 px abaixo da barra de status). */
  const collapseAt = WINDOW_HEIGHT - 64;

  const onScroll = useAnimatedScrollHandler((event) => {
    scrollY.value = event.contentOffset.y;
  });

  /* A janela grande fora da tela para de chover; a faixa de cima chove no lugar. */
  useAnimatedReaction(
    () => scrollY.value > collapseAt - 30,
    (now, before) => {
      if (now !== before) scheduleOnRN(setCollapsed, now);
    },
  );

  /*
   * Ícones da barra do celular escuros sobre o céu claro do dia; claros à
   * noite, na faixa encolhida e fora do Início.
   */
  const darkIcons = isSkyBright(useSkyHour()) && !collapsed;

  /* No app próprio do iPhone, pelas opções da tela das abas na pilha (lib/statusBar.ts). */
  const stack = useNavigation().getParent();

  useFocusEffect(
    useCallback(() => {
      const setStyle = (style: "dark" | "light") => {
        if (SCREEN_STATUS_BAR) stack?.setOptions({ statusBarStyle: style });
        else setStatusBarStyle(style, true);
      };

      setStyle(darkIcons ? "dark" : "light");

      return () => setStyle("light");
    }, [darkIcons, stack]),
  );

  const refresh = async () => {
    setRefreshing(true);
    await Promise.all([refetch(), refreshNotifications(queryClient), refreshWidgets(queryClient)]).finally(() => setRefreshing(false));
  };

  const openStreak = () => setStreakOpen(true);

  return (
    <View className="flex-1 bg-page">
      <Animated.ScrollView
        onScroll={onScroll}
        scrollEventThrottle={16}
        contentContainerStyle={{ paddingBottom: 32 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void refresh()} tintColor={palette.contrast} progressViewOffset={insets.top} />}
      >
        <HomeWindow paused={paused || collapsed || !screenActive} scrollY={scrollY} onTogglePause={() => setPaused((value) => !value)} onOpenStreak={openStreak} />
        <View style={{ marginTop: -34 }}>
          <ContinueCard book={home ? home.continueReading : undefined} />
        </View>
        <View className="mt-8">
          <HomeWidgets seenWidgetNews={home ? (home.preferences.seenWidgetNews ?? null) : undefined} />
        </View>
        <View className="mt-14">
          {/* Com a lista de seções mudando, espera os dados novos (a seção recém-colocada não aparece vazia). */}
          <HomeSections home={isPlaceholderData ? undefined : home} />
        </View>
      </Animated.ScrollView>

      <CompactHeader scrollY={scrollY} from={collapseAt} shown={collapsed} paused={paused || !screenActive} onOpenStreak={openStreak} />
      <StreakBanner />

      <StreakSheet visible={streakOpen} onClose={() => setStreakOpen(false)} bookTitle={home?.continueReading?.title} />
    </View>
  );
}
