import { useQueryClient } from "@tanstack/react-query";
import { Redirect, Tabs } from "expo-router";
import { CircleUser, Compass, House, Library, Users } from "lucide-react-native";
import { useCallback, useEffect } from "react";
import { View, type ColorValue } from "react-native";

import LoadingScreen from "@/components/common/LoadingScreen";
import { refreshNotifications, useUnreadCount } from "@/lib/notifications/queries";
import { useNotificationStream } from "@/lib/notifications/stream";
import { useMe } from "@/lib/session";
import { startStreakEngine } from "@/lib/streak/store";
import palette from "@/theme/palette";
import { TAB_BAR_STYLE } from "@/theme/tabBar";

/* Ícone da aba com o traço vermelho em cima quando ativa (a marca das abas do site). */
function TabIcon({ icon: Icon, color, size, focused, dot = false }: {
  icon: typeof House;
  color: ColorValue;
  size: number;
  focused: boolean;
  dot?: boolean;
}) {
  return (
    <View className="items-center">
      {focused && <View className="absolute -top-[9px] h-[3px] w-7 bg-danger" />}
      <Icon color={color as string} size={size} />
      {dot && <View className="absolute -right-1 -top-0.5 h-[9px] w-[9px] rounded-full border-2 border-darkest bg-danger" />}
    </View>
  );
}

/*
 * Abas do app, só para conta aprovada (sem sessão: login; não aprovada:
 * espera). Aqui ligam o canal de notificações em tempo real e a contagem da
 * sequência.
 */
export default function AppTabsLayout() {
  const queryClient = useQueryClient();
  const { data: me, isPending } = useMe();
  const approved = me?.status === "APPROVED";
  const { data: unread = 0 } = useUnreadCount(approved);

  const onNotifications = useCallback(() => void refreshNotifications(queryClient), [queryClient]);

  useNotificationStream(onNotifications, approved);

  useEffect(() => {
    if (approved) void startStreakEngine();
  }, [approved]);

  if (isPending) return <LoadingScreen />;
  if (!me) return <Redirect href="/login" />;
  if (!approved) return <Redirect href="/aguardando" />;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: palette.page },
        tabBarStyle: TAB_BAR_STYLE,
        tabBarActiveTintColor: palette.contrast,
        tabBarInactiveTintColor: `${palette.contrast}99`,
        tabBarLabelStyle: { fontFamily: "InstrumentSans_500Medium", fontSize: 11 },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Início",
          tabBarAccessibilityLabel: unread > 0 ? `Início, ${unread} notificações novas` : "Início",
          tabBarIcon: (props) => <TabIcon icon={House} {...props} dot={unread > 0} />,
        }}
      />
      <Tabs.Screen name="estante" options={{ title: "Estante", tabBarIcon: (props) => <TabIcon icon={Library} {...props} /> }} />
      <Tabs.Screen name="explorar" options={{ title: "Explorar", tabBarIcon: (props) => <TabIcon icon={Compass} {...props} /> }} />
      <Tabs.Screen name="pessoas" options={{ title: "Pessoas", tabBarIcon: (props) => <TabIcon icon={Users} {...props} /> }} />
      <Tabs.Screen name="conta" options={{ title: "Conta", tabBarIcon: (props) => <TabIcon icon={CircleUser} {...props} /> }} />
    </Tabs>
  );
}
