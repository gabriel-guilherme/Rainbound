import { Redirect, Tabs } from "expo-router";
import { CircleUser, Compass, House, Library, Users } from "lucide-react-native";

import LoadingScreen from "@/components/LoadingScreen";
import { useMe } from "@/lib/session";
import palette from "@/theme/palette";

/*
 * As abas do app, só para conta aprovada (sem sessão: login; não aprovada:
 * espera). As mesmas partes da navegação do site: Início, Estante,
 * Explorar, Pessoas e a conta.
 */
export default function AppTabsLayout() {
  const { data: me, isPending } = useMe();

  if (isPending) return <LoadingScreen />;
  if (!me) return <Redirect href="/login" />;
  if (me.status !== "APPROVED") return <Redirect href="/aguardando" />;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: palette.page },
        tabBarStyle: { backgroundColor: palette.darkest, borderTopColor: `${palette.contrast}22` },
        tabBarActiveTintColor: palette.contrast,
        tabBarInactiveTintColor: `${palette.contrast}80`,
        tabBarLabelStyle: { fontFamily: "InstrumentSans_500Medium", fontSize: 11 },
      }}
    >
      <Tabs.Screen name="index" options={{ title: "Início", tabBarIcon: ({ color, size }) => <House color={color} size={size} /> }} />
      <Tabs.Screen name="estante" options={{ title: "Estante", tabBarIcon: ({ color, size }) => <Library color={color} size={size} /> }} />
      <Tabs.Screen name="explorar" options={{ title: "Explorar", tabBarIcon: ({ color, size }) => <Compass color={color} size={size} /> }} />
      <Tabs.Screen name="pessoas" options={{ title: "Pessoas", tabBarIcon: ({ color, size }) => <Users color={color} size={size} /> }} />
      <Tabs.Screen name="conta" options={{ title: "Conta", tabBarIcon: ({ color, size }) => <CircleUser color={color} size={size} /> }} />
    </Tabs>
  );
}
