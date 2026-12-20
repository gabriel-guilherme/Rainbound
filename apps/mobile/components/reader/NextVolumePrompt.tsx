import { router } from "expo-router";
import { ArrowRight, Check } from "lucide-react-native";
import { useState } from "react";
import { Linking, Pressable, Text, View } from "react-native";
import Animated, { FadeInDown, FadeOutDown, ReduceMotion } from "react-native-reanimated";

import type { ReaderView } from "@rainbound/core/pages/contracts";
import { formatVolumeNumber } from "@rainbound/core/series/rules";

import Cover from "@/components/books/Cover";
import { SITE_URL } from "@/lib/config";
import palette from "@/theme/palette";

type NextVolume = NonNullable<ReaderView["nextVolume"]>;

/*
 * Ao chegar ao fim de um volume de série, o próximo, como no site: o
 * volume da estante (ler ou abrir), o que falta adicionar ou o aviso de
 * série completa/em dia. "Agora não" esconde até sair do leitor. A página
 * da série ainda abre no site (vem com o cadastro e as séries no app).
 */
export default function NextVolumePrompt({ next, atEnd, bottom }: { next: NextVolume; atEnd: boolean; bottom: number }) {
  const [dismissed, setDismissed] = useState(false);

  if (!atEnd || dismissed) return null;

  const { series, choice } = next;
  const openSeries = () => void Linking.openURL(`${SITE_URL}/library/series/${series.id}`);
  let title: string;
  let detail: string;
  let action: { label: string; onPress: () => void; primary: boolean };
  let picture;

  if (choice.kind === "book") {
    const number = formatVolumeNumber(choice.volumeNumber);
    const { book } = choice;

    title = `Próximo: volume ${number}`;
    detail = book.title;
    picture = <Cover uri={book.coverUrl} width={56} />;
    action = {
      label: `${book.hasFile ? "Ler" : "Abrir"} o volume ${number}`,
      primary: true,
      onPress: () => router.replace({ pathname: book.hasFile ? "/ler/[id]" : "/livro/[id]", params: { id: String(book.id) } }),
    };
  } else if (choice.kind === "missing") {
    const number = formatVolumeNumber(choice.volumeNumber);

    title = `Próximo: volume ${number}`;
    detail = `Ainda não está na sua estante · ${series.name}`;
    picture = (
      <View className="h-20 w-14 items-center justify-center border-2 border-dashed border-contrast/25">
        <Text className="font-display text-2xl text-contrast/60">{number}</Text>
      </View>
    );
    action = { label: `Adicionar o volume ${number}`, primary: false, onPress: openSeries };
  } else {
    title = choice.kind === "complete" ? "Fim da série" : "Em dia com a série";
    detail = choice.kind === "complete" ? `Não há mais volumes de ${series.name} para ler.` : `Quando sair o próximo volume de ${series.name}, adicione na página da série.`;
    picture = (
      <View className="h-20 w-14 items-center justify-center bg-status-read/15">
        <Check size={26} color={palette["status-read"]} />
      </View>
    );
    action = { label: "Ver a série", primary: false, onPress: openSeries };
  }

  return (
    <Animated.View
      entering={FadeInDown.duration(320).reduceMotion(ReduceMotion.System)}
      exiting={FadeOutDown.duration(200).reduceMotion(ReduceMotion.System)}
      accessibilityLabel="Próximo volume da série"
      className="absolute inset-x-2 flex-row gap-4 border-t-[6px] border-status-read bg-primary p-4"
      style={{ bottom }}
    >
      {picture}
      <View className="min-w-0 flex-1 gap-1">
        <Text className="font-sans text-xs uppercase tracking-[2px] text-status-read">Volume {formatVolumeNumber(next.volumeNumber)} lido</Text>
        <Text className="font-display text-2xl uppercase leading-7 text-contrast">{title}</Text>
        <Text numberOfLines={1} className="font-sans text-sm text-contrast/65">
          {detail}
        </Text>
        <View className="mt-2 flex-row flex-wrap gap-2">
          <Pressable accessibilityRole="button" onPress={action.onPress} className={`h-10 flex-row items-center gap-2 px-3 active:opacity-80 ${action.primary ? "bg-danger" : "border border-danger/60"}`}>
            <Text className={`font-display text-lg uppercase ${action.primary ? "text-primary" : "text-danger"}`}>{action.label}</Text>
            <ArrowRight size={16} color={action.primary ? palette.primary : palette.danger} />
          </Pressable>
          <Pressable accessibilityRole="button" onPress={() => setDismissed(true)} className="h-10 justify-center border border-contrast/25 px-3 active:opacity-80">
            <Text className="font-display text-lg uppercase text-contrast/80">Agora não</Text>
          </Pressable>
        </View>
      </View>
    </Animated.View>
  );
}
