import { Pressable, Text, View } from "react-native";
import Animated, { FadeInDown, ReduceMotion } from "react-native-reanimated";

import { statusLabel } from "@rainbound/core/books/labels";
import { getLastName, getSpineLookForBook, type SpineBook } from "@rainbound/core/books/spine";
import { formatChapter } from "@rainbound/core/chapters/rules";
import { formatVolumeNumber } from "@rainbound/core/series/rules";

import { resolveColor } from "@/lib/colors";
import { statusColors } from "@/lib/status";

/* No celular a estante encolhe para caber mais livros (o site usa zoom 0.8 abaixo de 640 px). */
export const SPINE_SCALE = 0.8;
/* Entrada: cada lombada desce até a tábua, uma depois da outra (as do fim da fileira não esperam demais). */
const ENTER_STEP_MS = 30;
const ENTER_MAX_INDEX = 16;
/* Espaço reservado no pé da lombada para o sobrenome ou o número do volume. */
const FOOT = 48;

/* Largura que a lombada ocupa na tábua (a fileira cheia é montada com ela). */
export function spineWidth(book: SpineBook, scale = SPINE_SCALE) {
  return Math.round(getSpineLookForBook(book).width * scale);
}

/*
 * Lombada de um livro, com as regras do site (core/books/spine.ts): a
 * largura sai do número de páginas, a cor da escolha ou do hash, o título
 * em pé, o sobrenome ou o número do volume no pé, a fita do status em cima
 * e o abandonado tombado. `raised`: a escolhida (sobe); `marked`: marcada
 * na seleção em massa (sobe com o contorno).
 */
export default function BookSpine({
  book,
  raised = false,
  marked = false,
  onPress,
  onLongPress,
  index = 0,
  scale = SPINE_SCALE,
}: {
  book: SpineBook;
  raised?: boolean;
  marked?: boolean;
  /* Tamanho em relação à lombada do site (os widgets usam menor, como o zoom do site). */
  scale?: number;
  /* Posição na fileira, para a entrada em sequência. */
  index?: number;
  onPress?: () => void;
  onLongPress?: () => void;
}) {
  const look = getSpineLookForBook(book);
  const width = Math.round(look.width * scale);
  const height = Math.round(look.height * scale);
  const fontSize = Math.round(look.fontSize * scale);
  const titleLength = height - FOOT - 12;
  const foreground = resolveColor(look.foreground);
  const tilted = book.status === "ABANDONED";
  const lift = raised || marked ? -18 : 0;

  const transform = tilted
    ? [{ translateY: lift - width * 0.12 }, { rotate: "-7deg" }]
    : [{ translateY: lift }];

  const foot =
    book.chapter != null
      ? formatChapter(book.chapter)
      : book.volumeNumber != null
        ? formatVolumeNumber(book.volumeNumber)
        : null;

  return (
    <Animated.View
      entering={FadeInDown.duration(220)
        .delay(Math.min(index, ENTER_MAX_INDEX) * ENTER_STEP_MS)
        .reduceMotion(ReduceMotion.System)}
    >
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${book.title}, ${statusLabel[book.status]}`}
      accessibilityState={{ selected: raised || marked }}
      onPress={onPress}
      onLongPress={onLongPress}
      delayLongPress={350}
      style={{
        width,
        height,
        marginLeft: tilted ? Math.round(height * 0.13) : 0,
        backgroundColor: resolveColor(look.background),
        transform,
        transformOrigin: tilted ? "right bottom" : "center",
      }}
    >
      <View className="absolute bottom-0 left-0 top-0 w-[3px] bg-white/5" />
      <View className="absolute bottom-0 right-0 top-0 w-[5px] bg-black/30" />
      <View className="absolute left-0 right-0 top-[5px] h-[4px] border-y opacity-30" style={{ borderColor: foreground }} />
      <View
        className="absolute -top-[7px] h-[20px] w-[8px]"
        style={{ left: width / 2 - 4, backgroundColor: statusColors[book.status] }}
      />

      <View
        style={{
          position: "absolute",
          width: titleLength,
          height: width,
          left: (width - titleLength) / 2,
          top: 12 + (titleLength - width) / 2,
          transform: [{ rotate: "-90deg" }],
          justifyContent: "center",
        }}
      >
        <Text
          numberOfLines={1}
          className="font-display-bold uppercase"
          style={{ color: foreground, fontSize, textAlign: "right", letterSpacing: 0.4 }}
        >
          {book.title}
        </Text>
      </View>

      {book.newChapters > 0 && (
        <View className="absolute bg-danger px-1" style={{ bottom: 34, alignSelf: "center" }}>
          <Text className="font-sans-bold text-[9px] text-primary">+{book.newChapters}</Text>
        </View>
      )}

      {foot ? (
        <View className="absolute bottom-2 min-w-[18px] items-center bg-black/35 px-0.5" style={{ alignSelf: "center" }}>
          <Text className="font-display text-[13px]" style={{ color: foreground }}>
            {foot}
          </Text>
        </View>
      ) : (
        <View
          style={{
            position: "absolute",
            width: FOOT - 8,
            height: width,
            left: (width - (FOOT - 8)) / 2,
            bottom: 6 + (FOOT - 8 - width) / 2,
            transform: [{ rotate: "-90deg" }],
            justifyContent: "center",
          }}
        >
          <Text numberOfLines={1} className="font-sans text-[8px] opacity-75" style={{ color: foreground, textAlign: "right" }}>
            {getLastName(book.creator)}
          </Text>
        </View>
      )}

      {(book.status === "READING" || book.status === "ABANDONED") && (
        <View className="absolute bottom-0 left-0 right-0 h-[3px] bg-black/40">
          <View className="h-full" style={{ width: `${Math.min(Math.max(book.percentage, 0), 100)}%`, backgroundColor: statusColors[book.status] }} />
        </View>
      )}

      {(raised || marked) && (
        <View pointerEvents="none" className={`absolute inset-0 border-2 ${marked ? "border-danger" : "border-contrast"}`} />
      )}
    </Pressable>
    </Animated.View>
  );
}
