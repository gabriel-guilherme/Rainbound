import { useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { ChevronLeft } from "lucide-react-native";
import { useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, Linking, Pressable, SectionList, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import type { NotificationGroup } from "@rainbound/core/notifications/server";
import { activityHref } from "@rainbound/core/reading/activityFormat";

import NotificationRow from "@/components/notifications/NotificationRow";
import { SITE_URL } from "@/lib/config";
import { markAllRead, useNotificationPages } from "@/lib/notifications/queries";
import palette from "@/theme/palette";

const dayFormat = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "long" });

/* "AAAA-MM-DD" do aparelho, para comparar com o dia de cada grupo (que a API calcula no mesmo fuso). */
function localDay(date: Date) {
  const pad = (value: number) => String(value).padStart(2, "0");

  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function dayLabel(day: string, now: number) {
  const today = new Date(now);
  const yesterday = new Date(now - 24 * 60 * 60 * 1000);

  if (day === localDay(today)) return "Hoje";
  if (day === localDay(yesterday)) return "Ontem";

  return dayFormat.format(new Date(`${day}T12:00:00`));
}

/*
 * Para onde a notificação leva: a atividade (rolando até o comentário) ou,
 * na de seguir de uma pessoa só, o perfil. Essas páginas chegam no app com
 * a parte social (etapa 5); até lá, abrem no site.
 */
function siteLink(group: NotificationGroup) {
  if (group.activityKey) {
    return `${SITE_URL}${activityHref(group.activityKey)}${group.commentId ? `#comentario-${group.commentId}` : ""}`;
  }

  return group.total === 1 ? `${SITE_URL}/u/${group.actors[0]?.username}` : null;
}

/*
 * Notificações em tela cheia (o sino do Início): agrupadas por dia, como
 * no site, de 20 em 20 ao rolar. Abrir marca tudo como lido; o que chega
 * com a tela aberta aparece na hora (canal em tempo real).
 */
export default function NotificationsScreen() {
  const queryClient = useQueryClient();
  const pages = useNotificationPages();
  const [now] = useState(() => Date.now());
  const marked = useRef(false);

  const groups = useMemo(() => pages.data?.pages.flatMap((page) => page.groups) ?? [], [pages.data]);

  useEffect(() => {
    if (marked.current || !pages.data) return;

    marked.current = true;
    if (groups.some((group) => group.unread)) void markAllRead(queryClient).catch(() => {});
  }, [pages.data, groups, queryClient]);

  const sections = useMemo(() => {
    const byDay = new Map<string, NotificationGroup[]>();

    for (const group of groups) byDay.set(group.day, [...(byDay.get(group.day) ?? []), group]);

    return [...byDay].map(([day, data]) => ({ title: dayLabel(day, now), data }));
  }, [groups, now]);

  return (
    <SafeAreaView edges={["top", "left", "right"]} className="flex-1 bg-page">
      <View className="flex-row items-center px-2">
        <Pressable accessibilityRole="button" onPress={() => router.back()} className="h-11 flex-row items-center gap-0.5 px-2">
          <ChevronLeft size={22} color={palette.contrast} />
          <Text className="font-sans text-[15px] text-contrast">Início</Text>
        </Pressable>
      </View>

      <SectionList
        sections={sections}
        keyExtractor={(group) => group.key}
        stickySectionHeadersEnabled={false}
        contentContainerClassName="gap-1.5 px-4 pb-12"
        ListHeaderComponent={
          <Text accessibilityRole="header" className="pb-2 pt-1 font-display text-[34px] uppercase text-contrast">
            Notificações
          </Text>
        }
        ListEmptyComponent={
          pages.isPending ? (
            <ActivityIndicator color={palette.contrast} className="py-10" />
          ) : (
            <Text className="py-10 text-center font-sans text-sm text-contrast/75">Nenhuma notificação ainda.</Text>
          )
        }
        renderSectionHeader={({ section }) => (
          <Text className="pb-1 pt-4 font-sans text-[11px] uppercase tracking-widest text-contrast/70">{section.title}</Text>
        )}
        renderItem={({ item }) => {
          const link = siteLink(item);

          return <NotificationRow group={item} now={now} onPress={link ? () => void Linking.openURL(link) : undefined} />;
        }}
        onEndReached={() => {
          if (pages.hasNextPage && !pages.isFetchingNextPage) void pages.fetchNextPage();
        }}
        onEndReachedThreshold={0.5}
        ListFooterComponent={pages.isFetchingNextPage ? <ActivityIndicator color={palette.contrast} className="py-6" /> : undefined}
      />
    </SafeAreaView>
  );
}
