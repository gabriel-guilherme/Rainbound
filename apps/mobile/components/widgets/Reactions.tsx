import { router } from "expo-router";
import { Heart, MessageCircle } from "lucide-react-native";
import { Text, View } from "react-native";

import { getAvatar } from "@rainbound/core/profile/avatar";
import type { loadReactionsData } from "@rainbound/core/widgets/reactions";

import Avatar from "@/components/common/Avatar";
import { useWidgetData } from "@/lib/widgets/data";
import palette from "@/theme/palette";

import type { WidgetProps } from "./types";
import WidgetCard from "./WidgetCard";
import WidgetState from "./WidgetState";

const DAYS = 30;

/*
 * "Repercussão": o que a atividade da pessoa recebeu nos últimos 30 dias:
 * curtidas, comentários e curtidas nos comentários dela, as atividades que
 * mais repercutiram e os últimos comentários. Abrir a atividade chega com
 * a parte social do app; por enquanto, o atalho leva às notificações.
 */
export default function Reactions({ variant, look }: WidgetProps) {
  const query = useWidgetData<typeof loadReactionsData>("reactions", variant, look);

  if (!query.data) {
    return (
      <WidgetCard title="Repercussão">
        <WidgetState query={query} />
      </WidgetCard>
    );
  }

  const { top, labels, latest, numbers } = query.data;

  return (
    <WidgetCard title="Repercussão" action={{ label: "Notificações", onPress: () => router.push("/notificacoes") }}>
      <Text className="-mt-2 font-sans text-xs text-contrast/55">Últimos {DAYS} dias</Text>

      <View className="flex-row flex-wrap gap-x-6 gap-y-2">
        {numbers.map((item) => (
          <View key={item.label} accessible className="flex-row items-baseline gap-1.5">
            <Text className="font-display text-[28px] text-contrast">{item.value}</Text>
            <Text className="font-sans text-xs text-contrast/60">{item.label}</Text>
          </View>
        ))}
      </View>

      {top.length === 0 ? (
        <Text className="font-sans text-sm text-contrast/70">Nenhuma curtida ou comentário nos últimos {DAYS} dias.</Text>
      ) : (
        <View className="gap-4">
          <View>
            <Text className="font-sans text-[11px] uppercase tracking-[2px] text-contrast/55">Mais repercutiram</Text>
            <View className="mt-1.5">
              {top.map(([key, score], index) => (
                <View
                  key={key}
                  accessible
                  accessibilityLabel={`${labels[key] ?? "Atividade"}: ${score.likes} curtidas, ${score.comments} comentários`}
                  className={`flex-row items-center justify-between gap-3 py-2 ${index > 0 ? "border-t border-contrast/10" : ""}`}
                >
                  <Text numberOfLines={1} className="min-w-0 shrink font-sans text-sm text-contrast">
                    {labels[key] ?? "Atividade"}
                  </Text>
                  <View className="flex-row items-center gap-2.5">
                    <View className="flex-row items-center gap-1">
                      <Heart size={12} color={`${palette.contrast}88`} />
                      <Text className="font-sans text-xs text-contrast/55">{score.likes}</Text>
                    </View>
                    <View className="flex-row items-center gap-1">
                      <MessageCircle size={12} color={`${palette.contrast}88`} />
                      <Text className="font-sans text-xs text-contrast/55">{score.comments}</Text>
                    </View>
                  </View>
                </View>
              ))}
            </View>
          </View>

          {latest.length > 0 && (
            <View>
              <Text className="font-sans text-[11px] uppercase tracking-[2px] text-contrast/55">Últimos comentários</Text>
              <View className="mt-1.5 gap-2">
                {latest.map((comment) => (
                  <View key={comment.id} accessible className="flex-row gap-2.5">
                    <Avatar avatar={getAvatar(comment.user)} size={24} />
                    <Text numberOfLines={2} className="min-w-0 flex-1 font-sans text-sm text-contrast/80">
                      <Text className="font-sans-medium text-contrast">{comment.user.name}</Text> {comment.body}
                    </Text>
                  </View>
                ))}
              </View>
            </View>
          )}
        </View>
      )}
    </WidgetCard>
  );
}
