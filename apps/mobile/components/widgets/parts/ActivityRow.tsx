import { BookCheck, BookOpen, Droplet, Heart, MessageCircle } from "lucide-react-native";
import { Text, View } from "react-native";

import { formatActivityWhen, NO_SOCIAL, type ActivityEvent, type ActivitySocial } from "@rainbound/core/reading/activityFormat";
import { formatVolumeNumber } from "@rainbound/core/series/rules";

import type { Jsonified } from "@/lib/widgets/data";
import palette from "@/theme/palette";

import Cover from "@/components/books/Cover";

const ICON = { started: BookOpen, finished: BookCheck, streak: Droplet };
const VERB = { started: "começou", finished: "terminou", streak: "chegou a" } as const;

/* "vol. 3", "vol. 1–4" (ou nada sem números). */
function volumeText(range: [number, number] | null) {
  if (!range) return "";

  const [from, to] = range;

  return from === to ? ` (vol. ${formatVolumeNumber(from)})` : ` (vol. ${formatVolumeNumber(from)}–${formatVolumeNumber(to)})`;
}

/*
 * Uma linha de atividade (o ActivityItem do site, só para ver): o que você
 * fez, o livro ou a série, quando e quantas curtidas e comentários teve.
 * Curtir e comentar chegam com a parte social do app.
 */
export default function ActivityRow({ event, social = NO_SOCIAL, now }: { event: Jsonified<ActivityEvent>; social?: Pick<ActivitySocial, "likes" | "comments">; now: number }) {
  const verb = event.kind === "volumes" ? event.verb : event.kind;
  const Icon = ICON[verb];
  const completes = (event.kind === "finished" || event.kind === "volumes") && event.completesSeries;

  let what: string;
  let note: string | null = null;
  let cover: string | null | undefined;

  if (event.kind === "streak") {
    what = `${event.days} dias seguidos lendo`;
  } else if (event.kind === "volumes") {
    what = `${event.count} volumes de ${event.series.name}${volumeText(event.range)}`;
    cover = event.covers[0]?.coverUrl ?? null;
  } else {
    what = `${event.title}${event.kind === "finished" && event.rating ? ` · ★ ${event.rating}` : ""}`;
    cover = event.coverUrl;
    if (event.series) note = `${event.series.name}${event.volumeNumber != null ? `, vol. ${formatVolumeNumber(event.volumeNumber)}` : ""}`;
  }

  const when = formatActivityWhen(new Date(event.at), now);

  return (
    <View accessible accessibilityLabel={`Você ${VERB[verb]} ${what}${completes ? ", completou a série" : ""}, ${when}`} className="flex-row gap-3 py-2.5">
      {cover === undefined ? (
        <View className="h-[46px] w-8 items-center justify-center bg-interaction/15">
          <Droplet size={16} color={palette.interaction} fill={palette.interaction} />
        </View>
      ) : (
        <Cover uri={cover} width={32} />
      )}

      <View className="min-w-0 flex-1 gap-0.5">
        <Text numberOfLines={2} className="font-sans text-sm leading-5 text-contrast/85">
          Você {VERB[verb]} <Text className="font-sans-semibold text-contrast">{what}</Text>
          {completes && <Text className="text-interaction"> · completou a série</Text>}
        </Text>
        {note && (
          <Text numberOfLines={1} className="font-sans text-xs text-contrast/60">
            {note}
          </Text>
        )}

        <View className="flex-row items-center gap-3">
          <View className="flex-row items-center gap-1">
            <Icon size={12} color={`${palette.contrast}99`} />
            <Text className="font-sans text-xs text-contrast/60">{when}</Text>
          </View>
          {social.likes > 0 && (
            <View className="flex-row items-center gap-1">
              <Heart size={12} color={palette.danger} fill={palette.danger} />
              <Text className="font-sans text-xs text-contrast/60">{social.likes}</Text>
            </View>
          )}
          {social.comments > 0 && (
            <View className="flex-row items-center gap-1">
              <MessageCircle size={12} color={`${palette.contrast}99`} />
              <Text className="font-sans text-xs text-contrast/60">{social.comments}</Text>
            </View>
          )}
        </View>
      </View>
    </View>
  );
}
