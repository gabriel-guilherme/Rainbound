import { router } from "expo-router";
import { Bell } from "lucide-react-native";
import { Pressable, Text, View } from "react-native";

import { useUnreadCount } from "@/lib/notifications/queries";
import palette from "@/theme/palette";

/* O sino do Início: o número de não lidas (em tempo real) e a lista ao tocar. */
export default function NotificationBell() {
  const { data: unread = 0 } = useUnreadCount();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={unread > 0 ? `Notificações, ${unread} novas` : "Notificações"}
      onPress={() => router.push("/notificacoes")}
      className="h-11 w-11 items-center justify-center"
    >
      <Bell size={24} color={palette.contrast} />
      {unread > 0 && (
        <View className="absolute right-0.5 top-1 h-[18px] min-w-[18px] items-center justify-center bg-danger px-1">
          <Text className="font-sans-bold text-[11px] text-primary">{unread > 99 ? "99+" : unread}</Text>
        </View>
      )}
    </Pressable>
  );
}
