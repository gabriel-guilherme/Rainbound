import { Pressable, Text, View } from "react-native";

import { describeNotification, formatNotificationWhen } from "@rainbound/core/notifications/format";
import type { NotificationGroup } from "@rainbound/core/notifications/server";

import Avatar from "@/components/common/Avatar";

const SHOWN_AVATARS = 2;

/*
 * Uma linha de notificações (o grupo do mesmo tipo, dia e atividade):
 * os avatares, a frase do site ("Ana e mais 3 curtiram sua atividade") e
 * quando. As novas têm o fundo mais forte e o ponto.
 */
export default function NotificationRow({ group, now, onPress }: { group: NotificationGroup; now: number; onPress?: () => void }) {
  return (
    <Pressable
      accessibilityRole={onPress ? "link" : undefined}
      disabled={!onPress}
      onPress={onPress}
      className={`flex-row items-center gap-3 p-3 ${group.unread ? "bg-primary" : "bg-primary/45"}`}
    >
      <View className="flex-row">
        {group.actors.slice(0, SHOWN_AVATARS).map((actor, index) => (
          <Avatar key={actor.id} avatar={actor.avatar} overlap={index > 0} />
        ))}
      </View>
      <View className="flex-1 gap-1">
        <Text className="font-sans text-sm leading-5 text-contrast">{describeNotification(group)}</Text>
        <Text className="font-sans text-xs text-contrast/70">{formatNotificationWhen(group.latestAt, now)}</Text>
      </View>
      {group.unread && <View accessibilityLabel="Nova" className="h-2 w-2 rounded-full bg-danger" />}
    </Pressable>
  );
}
